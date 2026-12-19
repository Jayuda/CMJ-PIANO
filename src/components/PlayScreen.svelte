<script lang="ts">
  import { untrack } from 'svelte';
  import Icon from './Icon.svelte';
  import Mascot from './Mascot.svelte';
  import PianoKeys from './PianoKeys.svelte';
  import Staff from './Staff.svelte';
  import TopBar from './TopBar.svelte';
  import { playFanfare, speakText, stopSpeech } from '../lib/audio';
  import { UI } from '../lib/i18n';
  import { held, mic, press, release } from '../lib/input/noteInput.svelte';
  import { randomNotes } from '../lib/music/curriculum';
  import { parseScore, range } from '../lib/music/score';
  import { midiName } from '../lib/music/theory';
  import { createPlayer } from '../lib/play/player.svelte';
  import { currentTarget } from '../lib/play/session';
  import type { Lesson, MascotMood, Piece, PlayMode, Settings, Summary } from '../lib/types';

  interface Props {
    id: string;
    piece: Piece | Lesson;
    title: string;
    subtitle?: string;
    tip?: string;
    settings: Settings;
    /** Songs let the child pick "wait for me" or "keep the beat". */
    modeSwitch?: boolean;
    onBack: () => void;
    onDone: (s: Summary) => void;
  }

  let { piece, title, subtitle, tip, settings, modeSwitch = false, onBack, onDone }: Props = $props();

  // The screen is rebuilt for every play-through, so these are fixed for its lifetime.
  const lang = untrack(() => settings.language);
  const t = UI[lang];
  const names = untrack(() => settings.note_names);
  const src = untrack(() => {
    const p = piece as Lesson;
    return p.random ? { ...p.score, notes: randomNotes(p.random.pool, p.random.count, Date.now() % 100000) } : p.score;
  });
  const score = parseScore(src);
  const [low, high] = range(score);
  let speed = $state(1);
  let started = $state(!untrack(() => tip));
  let mood = $state<MascotMood>('idle');
  let moodTimer: ReturnType<typeof setTimeout> | undefined;

  function setMood(m: MascotMood, ms: number) {
    mood = m;
    clearTimeout(moodTimer);
    moodTimer = setTimeout(() => (mood = 'idle'), ms);
  }

  const strict = untrack(() => (piece.anyOctave ? false : settings.strict_octave));
  const player = createPlayer({
      score,
      mode: untrack(() => piece.mode ?? 'wait'),
      strictOctave: strict,
      sound: () => settings.sound_enabled,
      speed: () => speed,
      onOutcome: (o) => {
        if (o === 'good') setMood('happy', 500);
        else if (o === 'wrong') setMood('oops', 700);
      },
      onDone: (summary) => {
        playFanfare(settings.sound_enabled);
        mood = 'excited';
        setTimeout(() => onDone(summary), 900);
      },
    });
  const mode = $derived(player.mode);

  function switchMode(m: PlayMode) {
    if (m !== mode) player.reset(m);
  }

  const target = $derived(currentTarget(player.session));
  const label = $derived(
    target ? target.pitches.map((p) => midiName(p, names, score.key)).join(' + ') : ''
  );
  const progressPct = $derived((100 * player.session.good) / Math.max(1, player.session.targets.length));

  function begin() {
    started = true;
    stopSpeech();
    if (mode === 'tempo') player.startClock();
  }

  $effect(() => {
    if (!started && tip) untrack(() => speakText(tip, lang, settings.voice_enabled));
    return () => stopSpeech();
  });
</script>

<div class="screen">
  <TopBar {title} {subtitle} {settings} {onBack}>
    <div class="progress" role="progressbar" aria-valuenow={Math.round(progressPct)} aria-valuemin="0" aria-valuemax="100">
      <i style={`width: ${progressPct}%`}></i>
    </div>
  </TopBar>

  <div class="sheet">
    <Staff
      {score}
      current={player.highlight}
      marks={player.session.marks}
      ghost={player.ghost}
      names={piece.labels ? names : null}
      fingers={piece.fingers}
      space={18}
    />
  </div>

  <div class="controls">
    <div class="status">
      <Mascot mascot={settings.selected_mascot} hat={settings.equipped_hat} {mood} size={74} />
      <div class="say">
        {#if player.demoAt !== null}
          <strong>{t.listenFirst}...</strong>
        {:else if mode === 'tempo' && started && !player.running && !player.session.done}
          <strong>{t.modeTempo}</strong>
        {:else if mode === 'tempo' && player.beat < 0}
          <strong class="count">{Math.ceil(-player.beat)}</strong>
        {:else if target}
          <span>{target.pitches.length > 1 ? t.playChord : t.playThis}</span>
          <strong>{label}</strong>
          {#if player.heardChord.length && target.pitches.length > 1}
            <small>{t.heardChord}: {player.heardChord.map((m) => midiName(m, names, score.key)).join(' + ')}</small>
          {/if}
        {:else}
          <strong>{t.greatJob}</strong>
        {/if}
      </div>
    </div>

    <div class="buttons">
      {#if modeSwitch}
        <div class="seg">
          <button class:active={mode === 'wait'} onclick={() => switchMode('wait')}>{t.modeWait}</button>
          <button class:active={mode === 'tempo'} onclick={() => switchMode('tempo')}>{t.modeTempo}</button>
        </div>
      {/if}
      {#if mode === 'tempo'}
        <label class="speed">
          <Icon name="metronome" size={20} />
          <input type="range" min="0.5" max="1.25" step="0.05" bind:value={speed} disabled={player.running} aria-label={t.tempo} />
          <span>{Math.round(score.tempo * speed)}</span>
        </label>
      {/if}
      {#if player.demoAt !== null}
        <button class="pill-btn" onclick={() => player.stopDemo()}><Icon name="stop" size={18} /> {t.stop}</button>
      {:else}
        <button class="pill-btn" onclick={() => player.playDemo()} disabled={player.running}><Icon name="ear" size={20} /> {t.listenFirst}</button>
      {/if}
      {#if mode === 'tempo' && started && !player.running && !player.session.done}
        <button class="pill-btn primary" onclick={() => player.startClock()}><Icon name="play" size={18} /> {t.start}</button>
      {/if}
    </div>
  </div>

  <PianoKeys
    low={Math.min(low, 60)}
    high={Math.max(high, low + 12)}
    targets={target && player.demoAt === null ? target.pitches : []}
    good={player.goodKey}
    wrong={player.wrongKey}
    held={held.notes}
    heard={mic.midi}
    {names}
    height={150}
    onpress={(m) => press(m)}
    onrelease={(m) => release(m)}
  />

  {#if !started && tip}
    <div class="veil">
      <div class="tip-card">
        <Mascot mascot={settings.selected_mascot} hat={settings.equipped_hat} mood="happy" size={120} />
        <div>
          <span class="tag">{title}</span>
          <p>{tip}</p>
          <div class="tip-buttons">
            <button class="pill-btn" onclick={() => player.playDemo()}><Icon name="ear" size={20} /> {t.listenFirst}</button>
            <button class="pill-btn primary" onclick={begin}><Icon name="play" size={18} /> {t.start}</button>
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .screen {
    position: relative;
    height: 100%;
    max-width: 1180px;
    margin: 0 auto;
    padding: 14px 20px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .progress {
    width: min(260px, 30vw);
    height: 14px;
    border-radius: 99px;
    background: #ffffff;
    box-shadow: inset 0 2px 4px rgba(30, 82, 128, 0.18);
    overflow: hidden;
  }

  .progress i {
    display: block;
    height: 100%;
    border-radius: 99px;
    background: linear-gradient(90deg, #6fd394, #22a45d);
    transition: width 0.3s ease;
  }

  .sheet {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
    padding: 10px 6px;
    border-radius: 26px;
    background: #ffffff;
    box-shadow: var(--shadow-soft);
    overflow: hidden;
  }

  .controls {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
  }

  .status {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .say {
    display: flex;
    flex-direction: column;
    padding: 8px 18px;
    border-radius: 20px;
    background: #ffffff;
    box-shadow: var(--shadow-soft);
    min-width: 200px;
  }

  .say span,
  .say small {
    font-weight: 800;
    color: var(--ink-soft);
  }

  .say strong {
    font-size: 30px;
    font-weight: 900;
    color: #2f80ed;
  }

  .say .count {
    font-size: 40px;
    color: #f5a623;
  }

  .buttons {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .seg {
    display: flex;
    padding: 4px;
    border-radius: 99px;
    background: #ffffff;
    box-shadow: var(--shadow-soft);
  }

  .seg button {
    padding: 8px 14px;
    border-radius: 99px;
    background: transparent;
    font-size: 15px;
    font-weight: 900;
    color: var(--ink-soft);
  }

  .seg button.active {
    background: #4d96ff;
    color: #ffffff;
  }

  .speed {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-radius: 99px;
    background: #ffffff;
    font-weight: 900;
    box-shadow: var(--shadow-soft);
  }

  .veil {
    position: absolute;
    inset: 0;
    z-index: 5;
    display: grid;
    place-items: center;
    padding: 20px;
    background: rgba(18, 44, 70, 0.34);
  }

  .tip-card {
    display: flex;
    align-items: center;
    gap: 22px;
    max-width: 720px;
    padding: 22px 30px 24px 22px;
    border-radius: 30px;
    background: #ffffff;
    border: 5px solid #ffd23f;
    animation: popIn 0.3s ease-out;
  }

  .tag {
    font-size: 15px;
    font-weight: 900;
    color: #c98800;
  }

  .tip-card p {
    margin: 6px 0 14px;
    font-size: 21px;
    font-weight: 800;
    line-height: 1.4;
  }

  .tip-buttons {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
</style>
