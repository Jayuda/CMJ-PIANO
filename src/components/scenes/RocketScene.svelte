<script lang="ts">
  import Buddy from './Buddy.svelte';
  import Cloud from './Cloud.svelte';
  import { clamp01, mixStops, wrap, type SceneProps } from '../../lib/storyEngine';

  let { s, mascot, hat, mood }: SceneProps = $props();

  const sky = $derived(
    mixStops([[142, 218, 247], [108, 152, 230], [61, 58, 140], [27, 24, 74], [20, 18, 58]], s.ratio)
  );
  const night = $derived(clamp01((s.ratio - 0.25) / 0.3));
  // Hover gently while waiting, shake a little while flying.
  const rx = $derived(500 + Math.sin(s.time * 1.4) * 14 * (1 - s.speed) + Math.sin(s.time * 30) * 1.5 * s.speed);
  const ry = $derived(262 + Math.sin(s.time * 2) * 6 * (1 - s.speed));
  const flame = $derived(14 + s.speed * 62 + Math.sin(s.time * 34) * 6);
  const moonY = $derived(48 - (s.worldLength - s.distance) * 0.8);
  const at = (f: number) => 200 + s.distance - f * s.worldLength;
</script>

<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice">
  <rect width="1000" height="400" fill={sky} />
  {#each Array.from({ length: 46 }) as _, i}
    <circle
      cx={(i * 197) % 1000}
      cy={wrap(i * 71, -s.distance * (0.12 + (i % 3) * 0.1), 460, 30)}
      r={1.5 + (i % 4) * 0.8}
      fill="#FFF7D6"
      opacity={night * (0.55 + 0.45 * Math.sin(s.time * 2 + i))}
    />
  {/each}

  <!-- Moon -->
  <g transform={`translate(500 ${moonY})`}>
    <circle r="150" fill="#FFF3C4" opacity="0.25" />
    <circle r="128" fill="#FFEFA8" />
    <circle cx="-74" cy="10" r="17" fill="#F2D77E" />
    <circle cx="76" cy="-18" r="22" fill="#F2D77E" />
    <circle cx="62" cy="52" r="11" fill="#F2D77E" />
    <path d="M-34 38 Q-24 26 -14 38 M14 38 Q24 26 34 38" fill="none" stroke="#6B5518" stroke-width="5" stroke-linecap="round" />
    <path d="M-24 58 Q0 82 24 58" fill="none" stroke="#6B5518" stroke-width="5" stroke-linecap="round" />
    <circle cx="-46" cy="56" r="10" fill="#FFB3A7" />
    <circle cx="46" cy="56" r="10" fill="#FFB3A7" />
  </g>

  <!-- Planets passed on the way -->
  <g transform={`translate(210 ${at(0.52)})`}>
    <circle r="52" fill="#FF9E6D" />
    <path d="M-48 -18 Q0 -4 49 -16 M-50 14 Q0 28 48 18" stroke="#F27D46" stroke-width="10" fill="none" />
    <ellipse rx="88" ry="17" fill="none" stroke="#FFE0A3" stroke-width="9" transform="rotate(-14)" />
  </g>
  <g transform={`translate(800 ${at(0.7)})`}>
    <circle r="42" fill="#4CC9B0" />
    <circle cx="-13" cy="-10" r="12" fill="#37A58F" />
    <circle cx="16" cy="13" r="8" fill="#37A58F" />
  </g>
  <g transform={`translate(840 ${at(0.4)}) rotate(-24)`}>
    <path d="M0 0 L-130 -10 L-130 10 Z" fill="#FFE066" opacity="0.5" />
    <path d="M0 -20 L6 -6 L21 -6 L9 3 L13 18 L0 9 L-13 18 L-9 3 L-21 -6 L-6 -6 Z" fill="#FFD23F" />
  </g>

  {#if night < 1}
    {#each Array.from({ length: 8 }) as _, i}
      <Cloud x={(i * 283 + 90) % 1000} y={wrap(i * 92, -s.distance * 0.75, 736, 120)} scale={0.9 + (i % 3) * 0.3} opacity={(1 - night) * 0.9} />
    {/each}
  {/if}

  <!-- Launch pad -->
  {#if s.distance < 500}
    <g transform={`translate(0 ${s.distance})`}>
      <path d="M0 356 Q250 326 500 350 T1000 340 V400 H0 Z" fill="#6CC070" />
      <rect x="420" y="344" width="160" height="22" rx="8" fill="#8D99AE" />
      <rect x="590" y="200" width="16" height="152" fill="#EF476F" />
      <path d="M590 214 L606 244 L590 274 L606 304 L590 334" stroke="#FFFFFF" stroke-width="4" fill="none" />
    </g>
  {/if}

  <g class:oops={s.oops}>
    <g transform={`translate(${rx} ${ry})`}>
      {#if s.speed > 0.03}
        <path d={`M-24 70 Q0 ${88 + flame * 1.7} 24 70 Z`} fill="#FF7B00" />
        <path d={`M-13 70 Q0 ${78 + flame} 13 70 Z`} fill="#FFE066" />
        {#each [0, 1, 2, 3] as i}
          {@const p = (s.time * 1.8 + i / 4) % 1}
          <circle cx={Math.sin(i * 2.4) * 20 * p} cy={100 + p * 110} r={6 + p * 15} fill="#FFFFFF" opacity={(1 - p) * 0.55 * s.speed} />
        {/each}
      {/if}
      <path d="M-44 26 L-82 78 L-34 66 Z M44 26 L82 78 L34 66 Z" fill="#EF476F" />
      <path d="M0 -118 Q58 -66 50 30 L34 72 H-34 L-50 30 Q-58 -66 0 -118 Z" fill="#F8F9FA" />
      <path d="M0 -118 Q30 -92 42 -58 H-42 Q-30 -92 0 -118 Z" fill="#EF476F" />
      <path d="M-46 46 H46 L34 72 H-34 Z" fill="#CED4DA" />
      <circle cy="-8" r="41" fill="#4D96FF" />
      <circle cy="-8" r="34" fill="#CBEFFF" />
    </g>
    <Buddy {mascot} {hat} {mood} x={rx} y={ry - 6} size={70} />
  </g>
</svg>
