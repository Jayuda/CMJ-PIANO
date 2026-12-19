<script lang="ts">
  import Buddy from './Buddy.svelte';
  import Cloud from './Cloud.svelte';
  import { GLYPHS } from '../../lib/music/glyphs';
  import { wrap, type SceneProps } from '../../lib/storyEngine';

  let { s, mascot, hat, mood }: SceneProps = $props();

  const listening = $derived(s.phase === 'listen');
  const flap = $derived(Math.sin(s.time * (listening ? 16 : 4)) * (listening ? 14 : 4));
  const beak = $derived(listening ? Math.abs(Math.sin(s.time * 9)) * 9 : 0);
  // A garland of flowers grows across the top as rounds are finished.
  const FLOWERS = 14;
  const grown = $derived(Math.round(s.ratio * FLOWERS));
  const COLORS = ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#6A4C93', '#FF8FAB'];
</script>

<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice">
  <rect width="1000" height="400" fill="#A8E6CF" />
  <rect width="1000" height="230" fill="#BDEBFF" />
  {#each [120, 520, 880] as b, i}
    <Cloud x={wrap(b, s.time * 6, 1200)} y={70 + (i % 2) * 30} scale={0.8} />
  {/each}

  <!-- Garland -->
  <path d="M20 30 Q500 90 980 30" stroke="#7F5539" stroke-width="4" fill="none" />
  {#each Array.from({ length: FLOWERS }) as _, i}
    {@const x = 50 + i * 65}
    {@const y = 30 + 60 * Math.sin((Math.PI * (x - 20)) / 960) * 0.95}
    {#if i < grown}
      <g transform={`translate(${x} ${y + 8})`}>
        {#each [0, 72, 144, 216, 288] as a}
          <ellipse rx="9" ry="14" transform={`rotate(${a}) translate(0 -12)`} fill={COLORS[i % COLORS.length]} />
        {/each}
        <circle r="8" fill="#FFE066" />
      </g>
    {:else}
      <circle cx={x} cy={y + 8} r="5" fill="#52B788" />
    {/if}
  {/each}

  <!-- Jungle tree with the branch -->
  <rect x="120" y="120" width="46" height="280" fill="#9C6B43" />
  <circle cx="110" cy="120" r="90" fill="#3FA66B" />
  <circle cx="200" cy="100" r="70" fill="#52B97B" />
  <path d="M150 230 Q260 215 390 228" stroke="#7F5539" stroke-width="16" stroke-linecap="round" fill="none" />

  <!-- The parrot -->
  <g transform={`translate(300 ${178 + (listening ? Math.sin(s.time * 8) * 3 : 0)})`}>
    <path d="M-10 40 L-30 110 L-6 96 L4 118 L14 50 Z" fill="#1982C4" />
    <ellipse cx="0" cy="10" rx="34" ry="46" fill="#E63946" />
    <path d={`M-20 0 Q-62 ${20 - flap} -40 50 Q-18 40 -10 20 Z`} fill="#FFCA3A" />
    <path d={`M-30 22 Q-58 ${44 - flap} -34 62`} stroke="#1982C4" stroke-width="7" fill="none" stroke-linecap="round" />
    <ellipse cx="2" cy="24" rx="18" ry="24" fill="#FF8C61" />
    <circle cx="6" cy="-30" r="26" fill="#E63946" />
    <circle cx="14" cy="-36" r="9" fill="#FFFFFF" />
    <circle cx="16" cy="-36" r="5" fill="#1D2433" />
    <path d={`M26 -30 Q48 -26 40 -8 Q34 ${-12 + beak / 2} 28 -14 Z`} fill="#FFB703" />
    <path d={`M28 -14 Q36 ${-6 + beak} 40 -8`} stroke="#E09F00" stroke-width="4" fill="none" />
    <path d="M-8 56 L-12 70 M8 56 L10 70" stroke="#FFB703" stroke-width="5" stroke-linecap="round" />
  </g>

  <!-- Notes the parrot sings -->
  {#if listening}
    {#each [0, 1, 2] as i}
      {@const p = (s.time * 0.9 + i / 3) % 1}
      <g transform={`translate(${350 + p * 200} ${150 - p * 80 - Math.sin(p * 9) * 10}) scale(9)`} opacity={1 - p}>
        <path d={GLYPHS.noteheadBlack.d} fill={COLORS[i + 1]} />
        <rect x="1.06" y="-3.4" width="0.16" height="3.3" fill={COLORS[i + 1]} />
      </g>
    {/each}
  {/if}

  <!-- Speech bubbles -->
  <g transform="translate(560 120)">
    <rect x="0" y="-36" width="230" height="64" rx="30" fill="#FFFFFF" />
    <path d={listening ? 'M10 10 L-24 30 L30 22 Z' : 'M200 22 L230 70 L170 26 Z'} fill="#FFFFFF" />
    {#if listening}
      {#each [0, 1, 2] as i}
        <circle cx={70 + i * 45} cy={-4 + Math.sin(s.time * 8 + i) * 4} r="9" fill="#E63946" />
      {/each}
    {:else}
      <text x="115" y="10" text-anchor="middle" font-size="34" font-weight="900" fill="#1F4E75">{s.text}</text>
    {/if}
  </g>

  <ellipse cx="760" cy="372" rx="90" ry="14" fill="#000" opacity="0.12" />
  <g class:oops={s.oops}>
    <Buddy {mascot} {hat} mood={listening ? 'idle' : mood} x={760} y={300} size={150} />
  </g>
</svg>
