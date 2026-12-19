<script lang="ts">
  import Buddy from './Buddy.svelte';
  import Cloud from './Cloud.svelte';
  import Critter, { type CritterKind } from './Critter.svelte';
  import { wrap, type SceneProps } from '../../lib/storyEngine';

  let { s, mascot, hat, mood }: SceneProps = $props();

  const CAR_X = 330;
  const RIVALS = [
    { color: '#FFD23F', dark: '#E0A800', kind: 'chick' as CritterKind, at: 0.22 },
    { color: '#52B788', dark: '#2D8A5F', kind: 'bunny' as CritterKind, at: 0.55 },
    { color: '#4D96FF', dark: '#2A6BD1', kind: 'bear' as CritterKind, at: 0.86 },
  ];
  const finishX = $derived(CAR_X - 130 + s.worldLength - s.distance);
  const bob = $derived(Math.sin(s.time * 26) * 1.6 * s.speed);
  // Rivals inch ahead while the player waits, but can always be caught again.
  const creep = $derived((1 - s.speed) * 45);
  const ahead = $derived(RIVALS.filter((r) => s.ratio < r.at).length);
</script>

{#snippet car(x: number, y: number, color: string, dark: string, wheel: number)}
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="0" cy="38" rx="104" ry="9" fill="#000" opacity="0.18" />
    <path d="M-98 22 Q-104 -8 -74 -12 L-50 -14 L40 -14 Q92 -12 100 12 L100 26 Q98 32 90 32 L-90 32 Q-98 32 -98 22 Z" fill={color} />
    <path d="M-98 14 L100 14 L100 26 Q98 32 90 32 L-90 32 Q-98 32 -98 22 Z" fill={dark} />
    <path d="M-104 -30 L-78 -30 L-74 -10 L-92 -10 Z" fill={dark} />
    <path d="M36 -14 L24 -44 L30 -44 L58 -13 Z" fill="#CBEFFF" stroke="#FFFFFF" stroke-width="3" />
    <circle cx="92" cy="6" r="7" fill="#FFF6C2" />
    {#each [-58, 60] as wx}
      <g transform={`translate(${wx} 30) rotate(${wheel})`}>
        <circle r="20" fill="#2B2D42" />
        <circle r="10" fill="#EDF2F4" />
        <path d="M-10 0 H10 M0 -10 V10" stroke="#8D99AE" stroke-width="3" />
      </g>
    {/each}
  </g>
{/snippet}

<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice">
  <rect width="1000" height="400" fill="#9BDCF7" />
  <circle cx="850" cy="125" r="38" fill="#FFE066" />
  {#each [100, 480, 860] as b, i}
    <Cloud x={wrap(b, s.distance * 0.06 + s.time * 4, 1300)} y={118 + (i % 2) * 34} scale={0.9} />
  {/each}
  {#each [0, 1, 2, 3] as i}
    <ellipse cx={wrap(i * 420, s.distance * 0.2, 1680, 340)} cy="270" rx="290" ry={88 + (i % 2) * 26} fill={i % 2 ? '#8FD694' : '#79C780'} />
  {/each}
  <rect y="236" width="1000" height="60" fill="#6CC070" />
  {#each [0, 1, 2, 3, 4, 5] as i}
    {@const x = wrap(i * 260, s.distance * 0.6, 1560)}
    {#if i % 3 === 2}
      <!-- Cheering friends -->
      <rect x={x - 62} y="214" width="124" height="34" rx="8" fill="#FF8C61" />
      {#each ['bunny', 'cat'] as k, j}
        <Critter kind={k as CritterKind} x={x - 28 + j * 56} y={200 - Math.abs(Math.sin(s.time * 6 + j * 1.5 + i)) * 12 * s.speed} scale={0.62} happy />
      {/each}
      <rect x={x - 62} y="226" width="124" height="24" rx="6" fill="#FFB48F" />
    {:else}
      <rect x={x - 8} y="196" width="16" height="54" rx="6" fill="#9C6B43" />
      <circle cx={x} cy="168" r="38" fill="#3FA66B" />
      <circle cx={x - 20} cy="188" r="24" fill="#52B97B" />
    {/if}
  {/each}

  <rect y="256" width="1000" height="144" fill="#5C677D" />
  <rect y="252" width="1000" height="8" fill="#FFFFFF" />
  {#each Array.from({ length: 22 }) as _, i}
    <rect x={wrap(i * 60, s.distance, 1320, 100)} y="252" width="30" height="8" fill="#EF476F" />
  {/each}
  {#each Array.from({ length: 10 }) as _, i}
    <rect x={wrap(i * 140, s.distance, 1400)} y="324" width="72" height="7" rx="3" fill="#F8F9FA" opacity="0.85" />
  {/each}

  <!-- Finish line -->
  {#if finishX < 1150}
    {#each Array.from({ length: 18 }) as _, i}
      <rect x={finishX + (i % 2) * 14} y={260 + Math.floor(i / 2) * 15.6} width="14" height="15.6" fill="#1D2433" />
      <rect x={finishX + ((i + 1) % 2) * 14} y={260 + Math.floor(i / 2) * 15.6} width="14" height="15.6" fill="#FFFFFF" />
    {/each}
    <rect x={finishX - 4} y="120" width="10" height="140" fill="#FFD23F" />
    <g transform={`translate(${finishX + 6} 120)`}>
      {#each Array.from({ length: 15 }) as _, i}
        <rect x={(i % 5) * 18} y={Math.floor(i / 5) * 16} width="18" height="16" fill={i % 2 ? '#FFFFFF' : '#1D2433'} />
      {/each}
    </g>
  {/if}

  {#each RIVALS as r, i}
    {@const x = CAR_X + (r.at - s.ratio) * 1500 + creep + Math.sin(s.time * 2 + i) * 6}
    {#if x > -140 && x < 1140}
      <Critter kind={r.kind} {x} y={248} scale={0.85} />
      {@render car(x, 280, r.color, r.dark, (s.distance + s.time * 60) * 2.4)}
    {/if}
  {/each}

  <g class:oops={s.oops}>
    {#if s.speed > 0.08}
      {#each [0, 1, 2] as i}
        {@const p = (s.time * 2.2 + i / 3) % 1}
        <circle cx={CAR_X - 112 - p * 70} cy={366 - p * 18} r={5 + p * 14} fill="#FFFFFF" opacity={(1 - p) * 0.7 * s.speed} />
        <rect x={CAR_X - 190 - i * 34} y={310 + i * 20} width={70 * s.speed} height="4" rx="2" fill="#FFFFFF" opacity="0.55" />
      {/each}
    {/if}
    <Buddy {mascot} {hat} {mood} x={CAR_X - 8} y={300 + bob} size={108} />
    {@render car(CAR_X, 344 + bob, '#FF4D5E', '#D62839', s.distance * 2.4)}
    <circle cx={CAR_X - 10} cy={345 + bob} r="14" fill="#FFFFFF" />
    <text x={CAR_X - 10} y={352 + bob} text-anchor="middle" font-size="20" font-weight="900" fill="#D62839">{ahead + 1}</text>
  </g>
</svg>
