<script lang="ts">
  import { GLYPHS, type GlyphName } from '../lib/music/glyphs';
  import { layoutScore, type Score, type ScoreEvent } from '../lib/music/score';
  import {
    keySignatureSteps,
    makePitch,
    eventLabel,
    NOTE_COLORS,
    noteName,
    spellMidi,
    staffPosition,
    type NoteNames,
    type Pitch,
  } from '../lib/music/theory';

  export type NoteMark = 'good' | 'miss';

  interface Props {
    score: Score;
    /** Event index of the note to play now (null: none). */
    current?: number | null;
    marks?: Record<number, NoteMark>;
    /** A wrong note just played, drawn faintly where the right one is. */
    ghost?: { midi: number; id: number } | null;
    names?: NoteNames | null;
    lyrics?: boolean;
    fingers?: boolean;
    /** Pixels per staff space. */
    space?: number;
    /** Keep the current note in view by scrolling. */
    follow?: boolean;
  }

  let {
    score,
    current = null,
    marks = {},
    ghost = null,
    names = null,
    lyrics = true,
    fingers = false,
    space = 16,
    follow = true,
  }: Props = $props();

  let width = $state(800);

  const INK = '#24364B';
  const COLORS = { pending: INK, current: '#2F80ED', good: '#22A45D', miss: '#F08A24' };

  const keySteps = $derived(keySignatureSteps(score.key));
  const [num, den] = $derived(score.time);
  // Header: clef, key signature, time signature (in staff spaces).
  const keyX = 4.4;
  const timeX = $derived(keyX + keySteps.length * 1.1 + 0.6);
  const headerW = $derived(timeX + (Math.max(num, den) >= 10 ? 3.6 : 2.4));
  // Start a little in, so a centred lyric or the focus box of the first note is not clipped.
  const layout = $derived(layoutScore(score, 1));

  const allPos = $derived(score.events.flatMap((e) => e.pitches.map((p) => staffPosition(p, score.clef))));
  const lowPos = $derived(Math.min(-3, ...allPos) - (fingers ? 0 : 0));
  const highPos = $derived(Math.max(11, ...allPos));
  // Vertical layout in px.
  const top = $derived((highPos - 8) * (space / 2) + space * (fingers ? 2.6 : 1.4));
  const bottomLine = $derived(top + 4 * space);
  const staffBottom = $derived(top + (8 - lowPos) * (space / 2) + space * 0.8);
  const labelY = $derived(staffBottom + space * 1.0);
  const lyricY = $derived(labelY + (names ? space * 2.3 : space * 0.6));
  const height = $derived(lyricY + (lyrics && score.events.some((e) => e.lyric) ? space * 1.6 : 0));

  const y = (pos: number) => bottomLine - pos * (space / 2);
  const contentX = $derived(headerW * space + space);
  const currentX = $derived(current !== null ? (layout.events[current]?.x ?? 0) * space : 0);
  const scroll = $derived(
    follow
      ? Math.max(0, Math.min(currentX - (width - contentX) * 0.3, layout.width * space - (width - contentX) + space * 2))
      : 0
  );

  function stateOf(i: number): keyof typeof COLORS {
    if (i === current) return 'current';
    return marks[i] ?? 'pending';
  }

  function head(e: ScoreEvent): GlyphName {
    return e.base === 'w' ? 'noteheadWhole' : e.base === 'h' ? 'noteheadHalf' : 'noteheadBlack';
  }

  function restGlyph(e: ScoreEvent): GlyphName {
    return ({ w: 'restWhole', h: 'restHalf', q: 'restQuarter', e: 'rest8th', s: 'rest16th' } as const)[e.base];
  }

  function ledgers(pos: number): number[] {
    const out: number[] = [];
    for (let p = -2; p >= pos; p -= 2) out.push(p);
    for (let p = 10; p <= pos; p += 2) out.push(p);
    return out;
  }

  function digits(n: number): GlyphName[] {
    return String(n)
      .split('')
      .map((d) => `timeSig${d}` as GlyphName);
  }

  const sharpPos = [8, 5, 9, 6, 3, 7, 4];
  const flatPos = [4, 7, 3, 6, 2, 5, 1];
  const keyPositions = $derived(
    (score.key >= 0 ? sharpPos : flatPos).slice(0, keySteps.length).map((p) => (score.clef === 'bass' ? p - 2 : p))
  );

  const ghostPitch = $derived<Pitch | null>(ghost ? spellMidi(ghost.midi, score.key) : null);
</script>

{#snippet glyph(name: GlyphName, gx: number, gy: number, fill: string)}
  <path d={GLYPHS[name].d} transform={`translate(${gx} ${gy}) scale(${space})`} {fill} />
{/snippet}

<div class="staff" bind:clientWidth={width} style={`height: ${height}px`}>
  <svg width={width} {height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="music staff">
    <defs>
      <clipPath id="staff-scroll">
        <rect x={contentX - space * 0.6} y="0" width={Math.max(0, width - contentX + space * 0.6)} {height} />
      </clipPath>
    </defs>

    <!-- The five lines -->
    {#each [0, 2, 4, 6, 8] as p}
      <line x1={space * 0.4} x2={width - space * 0.4} y1={y(p)} y2={y(p)} stroke={INK} stroke-width={space * 0.1} />
    {/each}
    <line x1={space * 0.4} x2={space * 0.4} y1={y(8)} y2={y(0)} stroke={INK} stroke-width={space * 0.12} />

    <!-- Clef, key and time -->
    {#if score.clef === 'treble'}
      {@render glyph('gClef', space * 1.0, y(2), INK)}
    {:else}
      {@render glyph('fClef', space * 1.0, y(6), INK)}
    {/if}
    {#each keyPositions as p, i}
      {@render glyph(score.key >= 0 ? 'accidentalSharp' : 'accidentalFlat', (keyX + i * 1.1) * space, y(p), INK)}
    {/each}
    {#each digits(num) as d, i}
      {@render glyph(d, (timeX + i * 1.9) * space, y(6), INK)}
    {/each}
    {#each digits(den) as d, i}
      {@render glyph(d, (timeX + i * 1.9) * space, y(2), INK)}
    {/each}

    <g clip-path="url(#staff-scroll)">
      <g class="strip" style={`transform: translateX(${contentX - scroll}px)`}>
        {#if current !== null && layout.events[current]}
          {@const cx = layout.events[current].x * space}
          <rect class="focus" x={cx - space * 1.2} y={y(highPos) - space} width={space * 3.6} height={y(lowPos) - y(highPos) + space * 2} rx={space} />
        {/if}

        {#each layout.bars as bx}
          <line x1={bx * space} x2={bx * space} y1={y(8)} y2={y(0)} stroke={INK} stroke-width={space * 0.12} />
        {/each}
        <line x1={(layout.width - 1.4) * space} x2={(layout.width - 1.4) * space} y1={y(8)} y2={y(0)} stroke={INK} stroke-width={space * 0.12} />
        <line x1={(layout.width - 0.8) * space} x2={(layout.width - 0.8) * space} y1={y(8)} y2={y(0)} stroke={INK} stroke-width={space * 0.5} />

        {#each layout.events as le (le.index)}
          {@const e = le.event}
          {@const st = stateOf(le.index)}
          {@const color = COLORS[st]}
          {@const nx = le.x * space}
          {#if e.kind === 'rest'}
            {@render glyph(restGlyph(e), nx, y(e.base === 'w' ? 6 : 4), st === 'pending' ? '#8FA3B8' : color)}
            {#if e.dotted}
              {@render glyph('augmentationDot', nx + space * 1.7, y(5), '#8FA3B8')}
            {/if}
          {:else}
            {@const positions = e.pitches.map((p) => staffPosition(p, score.clef))}
            {@const lo = Math.min(...positions)}
            {@const hi = Math.max(...positions)}
            {@const up = (lo + hi) / 2 < 4}
            {@const headW = GLYPHS[head(e)].w}
            <g class="note" class:current={st === 'current'} class:good={st === 'good'}>
              {#if st === 'current'}
                <circle class="halo" cx={nx + (headW * space) / 2} cy={y(positions[0])} r={space * 1.4} />
              {/if}
              {#each positions as pos, k}
                {#each ledgers(pos) as lp}
                  <line x1={nx - space * 0.45} x2={nx + (headW + 0.45) * space} y1={y(lp)} y2={y(lp)} stroke={INK} stroke-width={space * 0.12} />
                {/each}
                {#if le.accidentals[k] !== null}
                  {@const acc = le.accidentals[k] === 1 ? 'accidentalSharp' : le.accidentals[k] === -1 ? 'accidentalFlat' : 'accidentalNatural'}
                  {@render glyph(acc, nx - (GLYPHS[acc].w + 0.3) * space, y(pos), color)}
                {/if}
                {@render glyph(head(e), nx, y(pos), color)}
                {#if e.dotted}
                  {@render glyph('augmentationDot', nx + (headW + 0.45) * space, y(pos % 2 === 0 ? pos + 1 : pos), color)}
                {/if}
              {/each}
              {#if e.base !== 'w'}
                {@const sx = up ? nx + (headW - 0.06) * space : nx + 0.06 * space}
                {@const sy1 = up ? y(lo) : y(hi)}
                {@const sy2 = up ? y(hi) - space * 3.4 : y(lo) + space * 3.4}
                <line x1={sx} x2={sx} y1={sy1} y2={sy2} stroke={color} stroke-width={space * 0.12} />
                {#if e.base === 'e' || e.base === 's'}
                  {@const flag = (e.base === 'e' ? 'flag8th' : 'flag16th') + (up ? 'Up' : 'Down')}
                  {@render glyph(flag as GlyphName, sx - space * 0.06, sy2, color)}
                {/if}
              {/if}
              {#if e.tie}
                {@const next = layout.events[le.index + 1]}
                {#if next}
                  {@const ty = y(positions[0]) + (up ? space * 0.7 : -space * 0.7)}
                  {@const tx2 = next.x * space}
                  <path
                    d={`M${nx + headW * space * 0.8} ${ty} Q${(nx + tx2) / 2 + space / 2} ${ty + (up ? space : -space)} ${tx2 + space * 0.2} ${ty}`}
                    fill="none"
                    stroke={color}
                    stroke-width={space * 0.16}
                    stroke-linecap="round"
                  />
                {/if}
              {/if}
              {#if fingers && e.finger}
                <text class="finger" x={nx + (headW * space) / 2} y={y(Math.max(hi, 9)) - space * 1.2} font-size={space * 1.1}>{e.finger}</text>
              {/if}
              {#if names}
                {@const lab = eventLabel(e.pitches, names)}
                {@const lw = Math.max(2.3, 0.75 * lab.text.length + 0.9)}
                <g transform={`translate(${nx + (headW * space) / 2} ${labelY})`}>
                  <rect x={(-space * lw) / 2} y={-space * 0.85} width={space * lw} height={space * 1.7} rx={space * 0.85} fill={st === 'good' ? '#22A45D' : NOTE_COLORS[lab.step]} />
                  <text class="label" y={space * 0.42} font-size={space * (names === 'solfege' ? 0.95 : 1.15)}>{lab.text}</text>
                </g>
              {/if}
              {#if lyrics && e.lyric}
                <text class="lyric" x={nx + (headW * space) / 2} y={lyricY + space * 0.5} font-size={space * 1.05} fill={st === 'pending' ? '#4A6B8A' : color}>{e.lyric}</text>
              {/if}
            </g>
          {/if}
        {/each}

        {#if ghost && ghostPitch && current !== null && layout.events[current]}
          {#key ghost.id}
            {@const gx = layout.events[current].x * space + space * 2.2}
            {@const gp = staffPosition(ghostPitch, score.clef)}
            <g class="ghost">
              {#each ledgers(gp) as lp}
                <line x1={gx - space * 0.45} x2={gx + 1.6 * space} y1={y(lp)} y2={y(lp)} stroke="#F08A24" stroke-width={space * 0.12} />
              {/each}
              {#if ghostPitch.alter !== 0}
                {@render glyph(ghostPitch.alter > 0 ? 'accidentalSharp' : 'accidentalFlat', gx - space * 1.3, y(gp), '#F08A24')}
              {/if}
              {@render glyph('noteheadBlack', gx, y(gp), '#F08A24')}
              {#if names}
                <text class="label ghost-label" x={gx + space * 0.6} y={y(gp) - space * 1.2} font-size={space}>{noteName(ghostPitch, names)}</text>
              {/if}
            </g>
          {/key}
        {/if}
      </g>
    </g>
  </svg>
</div>

<style>
  .staff {
    position: relative;
    width: 100%;
    background: #ffffff;
    border-radius: 22px;
  }

  svg {
    display: block;
    overflow: visible;
  }

  .strip {
    transition: transform 0.45s cubic-bezier(0.22, 0.8, 0.3, 1);
  }

  .focus {
    fill: #eaf3ff;
  }

  .halo {
    fill: #2f80ed;
    opacity: 0.16;
    transform-box: fill-box;
    transform-origin: center;
    animation: halo 1.1s ease-in-out infinite;
  }

  .note.good {
    transform-box: fill-box;
    transform-origin: center;
    animation: pop 0.35s ease-out;
  }

  .label,
  .lyric,
  .finger {
    text-anchor: middle;
    font-weight: 900;
    font-family: var(--font-rounded);
  }

  .label {
    fill: #ffffff;
  }

  .ghost-label {
    fill: #f08a24;
  }

  .finger {
    fill: #7c5ce0;
  }

  .ghost {
    animation: ghost 0.9s ease-out forwards;
  }

  @keyframes halo {
    0%, 100% { transform: scale(0.85); }
    50% { transform: scale(1.12); }
  }

  @keyframes pop {
    0% { transform: scale(1); }
    40% { transform: scale(1.25); }
    100% { transform: scale(1); }
  }

  @keyframes ghost {
    0% { opacity: 0; transform: translateY(-4px); }
    15% { opacity: 0.9; transform: translateY(0); }
    70% { opacity: 0.8; }
    100% { opacity: 0; }
  }
</style>
