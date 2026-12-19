<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import ConfettiBurst from './ConfettiBurst.svelte';
  import Icon from './Icon.svelte';
  import Mascot from './Mascot.svelte';
  import PianoKeys from './PianoKeys.svelte';
  import Staff from './Staff.svelte';
  import TopBar from './TopBar.svelte';
  import GameScene from './scenes/GameScene.svelte';
  import { playFanfare, speakText, stopSpeech } from '../lib/audio';
  import { gamePieces, gameScore, type GameDef } from '../lib/games/games';
  import { UI } from '../lib/i18n';
  import { held, mic, press, release } from '../lib/input/noteInput.svelte';
  import { parseScore, range } from '../lib/music/score';
  import { midiName } from '../lib/music/theory';
  import { createPlayer } from '../lib/play/player.svelte';
  import { currentTarget } from '../lib/play/session';
  import { smoothDamp, type Motion, type SceneState } from '../lib/storyEngine';
  import type { MascotMood, Settings, Summary } from '../lib/types';

  interface Props {
    game: GameDef;
    settings: Settings;
    onBack: () => void;
    onDone: (s: Summary) => void;
  }

  let { game, settings, onBack, onDone }: Props = $props();

  const lang = untrack(() => settings.language);
  const t = UI[lang];
  const names = untrack(() => settings.note_names);
  const pieces = untrack(() => gamePieces(game));
  let piece = $state(0);
  const seed = Date.now() % 100000;

  /** World pixels per right note. */
  const PX = 300;

  /** card: a story card is showing. play: notes move the world. ending: the last card. */
  let phase = $state<'card' | 'play' | 'ending' | 'done'>('card');
  let chapter = $state(0);
  let motion = $state.raw<Motion>({ value: 0, velocity: 0 });
  let time = $state(0);
  let mood = $state<MascotMood>('idle');
  let oops = $state(false);
  let echoPhase = $state<'listen' | 'play'>('play');
  let summary: Summary | null = null;
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  function later(name: string, ms: number, fn: () => void) {
    clearTimeout(timers.get(name));
    timers.set(name, setTimeout(fn, ms));
  }

  // The score can change on the first card (piece chooser), so it lives in state.
  let score = $state.raw(parseScore(untrack(() => gameScore(game, 0, seed))));
  const tempoMode = untrack(() => game.mode === 'tempo');

  const player = createPlayer({
    score: untrack(() => score),
    mode: untrack(() => game.mode ?? 'wait'),
    strictOctave: untrack(() => settings.strict_octave),
    sound: () => settings.sound_enabled,
    onOutcome: (o, st) => {
      if (o === 'good') {
        mood = 'happy';
        later('mood', 450, () => (mood = 'idle'));
        checkChapter(st.cursor);
        maybeEcho();
      } else if (o === 'wrong') {
        oops = true;
        mood = 'oops';
        later('oops', 420, () => (oops = false));
        later('mood', 700, () => (mood = 'idle'));
      }
    },
    onDone: (s) => {
      summary = s;
      playFanfare(settings.sound_enabled);
      mood = 'excited';
      later('ending', 1800, () => showCard('ending'));
    },
  });

  const total = $derived(player.session.targets.length);
  /** The note index where each chapter ends. */
  const ends = $derived([Math.round(total / 3), Math.round((2 * total) / 3), total]);
  const marks = $derived(ends.map((e) => e / Math.max(1, total)));
  const worldLength = $derived(Math.max(1, total) * PX);
  const tokens = $derived(player.session.targets.map((tg) => tg.pitches.map((p) => midiName(p, names, score.key)).join('')));
  const target = $derived(currentTarget(player.session));
  const sceneState = $derived<SceneState>({
    unit: player.session.cursor,
    units: total,
    text: tokens[player.session.cursor] ?? '',
    typed: 0,
    distance: motion.value,
    worldLength,
    ratio: motion.value / worldLength,
    speed: Math.min(1, motion.velocity / 220),
    time,
    chapter,
    marks,
    tokens,
    oops,
    phase: echoPhase,
  });

  const cardText = $derived(
    phase === 'ending' || phase === 'done'
      ? game.ending[lang]
      : chapter === 0
        ? `${game.intro[lang]} ${game.chapters[0][lang]}`
        : game.chapters[chapter][lang]
  );

  function showCard(next: 'card' | 'ending') {
    phase = next;
    player.locked = true;
    speakText(cardText, lang, settings.voice_enabled);
  }

  function checkChapter(cursor: number) {
    if (tempoMode || player.session.done) return;
    const c = ends.findIndex((e) => cursor < e);
    if (c > chapter) {
      chapter = c;
      player.locked = true;
      later('card', 1300, () => showCard('card'));
    }
  }

  /** Echo game: before each group of notes, the parrot sings it first. */
  async function maybeEcho() {
    if (!game.echo || player.session.done || phase !== 'play') return;
    const c = player.session.cursor;
    if (c % game.echo !== 0) return;
    player.locked = true;
    echoPhase = 'listen';
    await new Promise((r) => setTimeout(r, 500));
    await player.playDemo(c, Math.min(c + game.echo, total));
    echoPhase = 'play';
    player.locked = false;
  }

  function choosePiece(i: number) {
    piece = i;
    score = parseScore(gameScore(game, i, seed + i));
    player.reset(undefined, score);
  }

  function go() {
    if (phase === 'card') {
      stopSpeech();
      phase = 'play';
      player.locked = false;
      if (tempoMode && !player.running) player.startClock();
      maybeEcho();
    } else if (phase === 'ending' && summary) {
      phase = 'done';
      stopSpeech();
      onDone(summary);
    }
  }

  let raf: number | null = null;
  let last = 0;
  function frame(ts: number) {
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
    last = ts;
    time += dt;
    if (dt > 0) motion = smoothDamp(motion, player.session.good * PX, 0.5, dt);
    raf = requestAnimationFrame(frame);
  }

  onMount(() => {
    raf = requestAnimationFrame(frame);
    showCard('card');
  });

  onDestroy(() => {
    if (raf !== null) cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    stopSpeech();
  });

  const [low, high] = $derived(range(score));
</script>

<ConfettiBurst active={phase === 'ending'} />

<div class="screen" style={`--c: ${game.color}`}>
  <TopBar title={game.title[lang]} subtitle={pieces.length > 1 ? pieces[piece].title[lang] : game.subtitle[lang]} {settings} {onBack}>
    <div class="route" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(sceneState.ratio * 100)}>
      <div class="fill" style={`width: ${sceneState.ratio * 100}%`}></div>
      {#each marks as m}
        <i class:reached={sceneState.ratio >= m - 0.002} style={`left: ${m * 100}%`}></i>
      {/each}
    </div>
  </TopBar>

  <div class="sheet">
    <Staff
      {score}
      current={player.highlight}
      marks={player.session.marks}
      ghost={player.ghost}
      names={game.labels ? names : null}
      lyrics={false}
      space={13}
    />
  </div>

  <section class="stage">
    <GameScene scene={game.scene} s={sceneState} mascot={settings.selected_mascot} hat={settings.equipped_hat} {mood} />

    {#if phase === 'play' && target}
      <div class="hint" class:listen={echoPhase === 'listen'}>
        {#if echoPhase === 'listen'}
          <Icon name="ear" size={22} /> {t.listenFirst}
        {:else if tempoMode && player.beat < 0}
          {Math.ceil(-player.beat)}
        {:else}
          {target.pitches.map((p) => midiName(p, names, score.key)).join(' + ')}
        {/if}
      </div>
    {/if}

    {#if phase === 'card' || phase === 'ending' || phase === 'done'}
      <div class="veil">
        <div class="card">
          <Mascot mascot={settings.selected_mascot} hat={settings.equipped_hat} mood={phase === 'card' ? 'idle' : 'excited'} size={104} />
          <div class="copy">
            <span class="tag">{phase === 'card' ? `${t.chapter} ${chapter + 1} / 3` : t.theEnd}</span>
            <p>{cardText}</p>
            {#if phase === 'card' && chapter === 0 && pieces.length > 1 && player.session.good === 0}
              <div class="chips">
                {#each pieces as p, i}
                  <button class="chip" class:active={i === piece} onclick={() => choosePiece(i)}>{p.title[lang]}</button>
                {/each}
              </div>
            {/if}
            <button class="pill-btn primary" onclick={go} disabled={phase === 'done'}>
              <Icon name="play" size={18} />
              {phase === 'card' ? t.start : t.finish}
            </button>
          </div>
        </div>
      </div>
    {/if}
  </section>

  <PianoKeys
    low={Math.min(low, high - 12)}
    {high}
    targets={target && phase === 'play' && echoPhase === 'play' ? target.pitches : []}
    good={player.goodKey}
    wrong={player.wrongKey}
    held={held.notes}
    heard={mic.midi}
    {names}
    height={112}
    onpress={(m) => press(m)}
    onrelease={(m) => release(m)}
  />
</div>

<style>
  .screen {
    position: relative;
    z-index: 1;
    height: 100%;
    max-width: 1180px;
    margin: 0 auto;
    padding: 12px 20px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .route {
    position: relative;
    width: min(300px, 32vw);
    height: 16px;
    margin-right: 12px;
    border-radius: 99px;
    background: #ffffff;
    box-shadow: inset 0 2px 4px rgba(30, 82, 128, 0.18);
  }

  .fill {
    height: 100%;
    min-width: 16px;
    border-radius: 99px;
    background: var(--c);
  }

  .route i {
    position: absolute;
    top: 50%;
    width: 24px;
    height: 24px;
    margin: -12px 0 0 -12px;
    border-radius: 50%;
    background: #ffffff;
    border: 5px solid #c6dff0;
  }

  .route i.reached {
    background: #ffd23f;
    border-color: var(--c);
  }

  .sheet {
    flex-shrink: 0;
    padding: 4px;
    border-radius: 22px;
    background: #ffffff;
    box-shadow: var(--shadow-soft);
  }

  .stage {
    position: relative;
    flex: 1;
    min-height: 160px;
    overflow: hidden;
    border-radius: 26px;
    border: 5px solid #ffffff;
    box-shadow: var(--shadow-soft);
  }

  .hint {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 22px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.92);
    font-size: 26px;
    font-weight: 900;
    color: #2f80ed;
    box-shadow: var(--shadow-soft);
  }

  .hint.listen {
    color: #e63946;
    font-size: 20px;
  }

  .veil {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 14px;
    background: rgba(18, 44, 70, 0.34);
  }

  .card {
    display: flex;
    align-items: center;
    gap: 20px;
    max-width: 680px;
    padding: 18px 28px 20px 20px;
    border-radius: 28px;
    background: #ffffff;
    border: 5px solid var(--c);
    animation: popIn 0.3s ease-out;
  }

  .copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .tag {
    font-size: 14px;
    font-weight: 900;
    color: color-mix(in srgb, var(--c) 75%, #10202f);
  }

  .copy p {
    margin: 0 0 4px;
    font-size: 20px;
    font-weight: 800;
    line-height: 1.35;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .chip {
    padding: 6px 12px;
    border-radius: 99px;
    background: #eef4fa;
    font-weight: 800;
    font-size: 14px;
    color: var(--ink-soft);
  }

  .chip.active {
    background: var(--c);
    color: #ffffff;
  }
</style>
