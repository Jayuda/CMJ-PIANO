<script lang="ts">
  import { untrack } from 'svelte';
  import Buddy from './Buddy.svelte';
  import Cloud from './Cloud.svelte';
  import { wrap, type SceneProps } from '../../lib/storyEngine';

  let { s, mascot, hat, mood }: SceneProps = $props();

  const COLORS = ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#6A4C93', '#FF8FAB', '#F78C35'];
  const color = (i: number) => COLORS[(i * 3) % COLORS.length];

  // Remember where the last balloon was popped, to draw the burst.
  let popped = $state<{ i: number; at: number } | null>(null);
  let last = untrack(() => s.unit);
  $effect(() => {
    const { unit, time } = s;
    untrack(() => {
      if (unit !== last) {
        popped = { i: last, at: time };
        last = unit;
      }
    });
  });
  const burst = $derived(popped ? Math.min(1, (s.time - popped.at) / 0.6) : 1);
  const upcoming = $derived([1, 2, 3].filter((k) => s.unit + k < s.units));
</script>

{#snippet balloon(x: number, y: number, r: number, fill: string, label: string, sway: number)}
  <g transform={`translate(${x} ${y}) rotate(${sway})`}>
    <path d={`M0 ${r * 1.15} Q${-r * 0.3} ${r * 1.9} ${r * 0.15} ${r * 2.7}`} stroke="#5C677D" stroke-width="2.5" fill="none" />
    <ellipse rx={r} ry={r * 1.15} fill={fill} />
    <path d={`M${-r * 0.12} ${r * 1.12} L${r * 0.12} ${r * 1.12} L0 ${r * 1.25} Z`} fill={fill} />
    <ellipse cx={-r * 0.38} cy={-r * 0.45} rx={r * 0.16} ry={r * 0.28} fill="#FFFFFF" opacity="0.55" />
    {#if label}
      <text y={r * 0.32} text-anchor="middle" font-size={r * 0.85} font-weight="900" fill="#FFFFFF">{label}</text>
    {/if}
  </g>
{/snippet}

<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice">
  <defs>
    <linearGradient id="balloon-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7FC8F8" />
      <stop offset="1" stop-color="#E4F6FF" />
    </linearGradient>
  </defs>
  <rect width="1000" height="400" fill="url(#balloon-sky)" />
  {#each [80, 420, 760] as b, i}
    <Cloud x={wrap(b, s.time * 10, 1200)} y={60 + (i % 2) * 50} scale={0.9} opacity={0.8} />
  {/each}
  <path d="M0 330 Q250 300 500 330 T1000 325 V400 H0 Z" fill="#8FD694" />
  <rect y="360" width="1000" height="40" fill="#6CC070" />

  <!-- Balloons waiting below, rising slowly -->
  {#each upcoming as k}
    {@const i = s.unit + k}
    {@render balloon(500 + (k % 2 ? -1 : 1) * (110 + k * 60), 230 + k * 28 + Math.sin(s.time * 1.5 + k) * 6, 40 - k * 4, color(i), s.tokens[i] ?? '', Math.sin(s.time + k) * 5)}
  {/each}

  <!-- The balloon to pop now -->
  {#if s.unit < s.units}
    {@render balloon(500, 150 + Math.sin(s.time * 2) * 8, 64, color(s.unit), s.text, Math.sin(s.time * 1.3) * 4)}
  {/if}

  <!-- Pop! -->
  {#if popped && burst < 1}
    <g transform="translate(500 150)" opacity={1 - burst}>
      {#each Array.from({ length: 10 }) as _, k}
        {@const a = (k / 10) * Math.PI * 2}
        <path d="M0 -8 L5 0 L0 8 L-5 0 Z" transform={`translate(${Math.cos(a) * 120 * burst} ${Math.sin(a) * 120 * burst}) rotate(${k * 40})`} fill={color(popped.i)} />
      {/each}
      <circle r={30 + burst * 70} fill="none" stroke={color(popped.i)} stroke-width={8 * (1 - burst)} />
    </g>
  {/if}

  <!-- Popped count as a little pile of ribbons -->
  {#each Array.from({ length: Math.min(s.unit, 20) }) as _, k}
    <rect x={60 + (k % 10) * 18} y={366 - Math.floor(k / 10) * 14} width="14" height="10" rx="3" fill={color(k)} />
  {/each}

  <g class:oops={s.oops}>
    <Buddy {mascot} {hat} {mood} x={840} y={300} size={140} />
  </g>
</svg>
