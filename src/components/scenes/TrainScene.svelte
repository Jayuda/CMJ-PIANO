<script lang="ts">
  import Buddy from './Buddy.svelte';
  import Cloud from './Cloud.svelte';
  import Critter, { type CritterKind } from './Critter.svelte';
  import { wrap, type SceneProps } from '../../lib/storyEngine';

  let { s, mascot, hat, mood }: SceneProps = $props();

  const ENGINE_X = 690;
  const FRIENDS: { kind: CritterKind; color: string; dark: string }[] = [
    { kind: 'bunny', color: '#FFD23F', dark: '#E0A800' },
    { kind: 'bear', color: '#4CC9B0', dark: '#2A9D8F' },
    { kind: 'chick', color: '#A98DF2', dark: '#7C5CE0' },
  ];
  const wagonX = (i: number) => ENGINE_X - 182 - i * 152;
  const markPx = (i: number) => s.marks[i] * s.worldLength;
  const aboard = (i: number) => s.distance >= markPx(i) - 14;
  const bob = $derived(Math.sin(s.time * 18) * 1.4 * s.speed);
</script>

{#snippet wheel(x: number, r: number)}
  <g transform={`translate(${x} ${352 - r}) rotate(${(s.distance / r) * 57.3})`}>
    <circle {r} fill="#3D405B" />
    <circle r={r * 0.62} fill="#F4F1DE" />
    <path d={`M${-r * 0.6} 0 H${r * 0.6} M0 ${-r * 0.6} V${r * 0.6}`} stroke="#3D405B" stroke-width="4" />
  </g>
{/snippet}

<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice">
  <rect width="1000" height="400" fill="#FFE3B8" />
  <rect width="1000" height="150" fill="#B8E6F5" />
  <circle cx="160" cy="130" r="36" fill="#FFD166" />
  {#each [60, 520, 940] as b, i}
    <Cloud x={wrap(b, s.distance * 0.07 + s.time * 4, 1350)} y={114 + (i % 2) * 28} scale={0.85} />
  {/each}
  {#each [0, 1, 2, 3] as i}
    <path
      d="M-230 130 L-60 -20 L10 24 L80 -34 L240 130 Z"
      transform={`translate(${wrap(i * 430, s.distance * 0.14, 1720, 300)} 190)`}
      fill={i % 2 ? '#9AC7B0' : '#83B8A0'}
    />
  {/each}
  <rect y="262" width="1000" height="140" fill="#7CC67E" />
  {#each Array.from({ length: 7 }) as _, i}
    {@const x = wrap(i * 230, s.distance * 0.55, 1610)}
    {#if i % 3 === 0}
      <rect x={x - 40} y="222" width="80" height="50" rx="6" fill="#FFF1E0" />
      <path d={`M${x - 50} 226 L${x} 186 L${x + 50} 226 Z`} fill="#E76F51" />
      <rect x={x - 11} y="242" width="22" height="30" rx="4" fill="#9C6B43" />
    {:else}
      <rect x={x - 6} y="232" width="12" height="40" fill="#9C6B43" />
      <path d={`M${x} 160 L${x + 32} 244 H${x - 32} Z`} fill="#3FA66B" />
    {/if}
  {/each}

  <!-- Stations stop beside the wagon each friend will ride in -->
  {#each FRIENDS as f, i}
    {@const x = wagonX(i) + markPx(i) - s.distance}
    {#if x > -240 && x < 1240}
      <rect x={x - 105} y="284" width="210" height="46" rx="6" fill="#C9ADA7" />
      <rect x={x - 105} y="280" width="210" height="10" rx="5" fill="#F2E9E4" />
      <rect x={x - 92} y="190" width="10" height="92" fill="#9C6B43" />
      <rect x={x + 82} y="190" width="10" height="92" fill="#9C6B43" />
      <path d={`M${x - 120} 198 L${x - 96} 164 H${x + 96} L${x + 120} 198 Z`} fill={f.dark} />
      <circle cx={x} cy="181" r="13" fill="#FFFFFF" />
      <path d={`M${x} 173 V181 H${x + 6}`} stroke="#3D405B" stroke-width="3" fill="none" />
      {#if !aboard(i)}
        <Critter kind={f.kind} {x} y={238 - Math.abs(Math.sin(s.time * 4)) * 8} scale={0.95} happy />
      {/if}
    {/if}
  {/each}

  <!-- Track -->
  <rect y="346" width="1000" height="54" fill="#B08968" />
  {#each Array.from({ length: 24 }) as _, i}
    <rect x={wrap(i * 50, s.distance, 1200, 100)} y="354" width="24" height="14" rx="3" fill="#7F5539" />
  {/each}
  <rect y="351" width="1000" height="7" fill="#6C757D" />

  <g class:oops={s.oops}>
    {#each FRIENDS as f, i}
      {@const x = wagonX(i)}
      <rect x={x + 60} y="318" width="32" height="8" fill="#3D405B" />
      {#if aboard(i)}
        <g class="hop-in">
          <Critter kind={f.kind} {x} y={252 - bob * 2} scale={0.95} happy />
        </g>
      {/if}
      <rect x={x - 64} y={274 + bob} width="128" height="56" rx="12" fill={f.color} />
      <rect x={x - 70} y={268 + bob} width="140" height="14" rx="7" fill={f.dark} />
      {@render wheel(x - 34, 17)}
      {@render wheel(x + 34, 17)}
    {/each}

    <!-- Engine -->
    {#if s.speed > 0.06}
      {#each [0, 1, 2, 3] as i}
        {@const p = (s.time * 0.9 + i / 4) % 1}
        <circle cx={ENGINE_X + 74 - p * 150 * s.speed} cy={200 - p * 80} r={9 + p * 22} fill="#FFFFFF" opacity={(1 - p) * 0.85 * s.speed} />
      {/each}
    {/if}
    <g transform={`translate(${ENGINE_X} ${bob})`}>
      <rect x="-76" y="186" width="100" height="142" rx="12" fill="#E63946" />
      <rect x="-62" y="204" width="72" height="66" rx="10" fill="#CBEFFF" />
    </g>
    <Buddy {mascot} {hat} {mood} x={ENGINE_X - 26} y={238 + bob} size={86} />
    <g transform={`translate(${ENGINE_X} ${bob})`}>
      <rect x="-76" y="268" width="100" height="62" fill="#E63946" />
      <rect x="-88" y="176" width="124" height="18" rx="9" fill="#B5172C" />
      <rect x="18" y="246" width="100" height="84" rx="26" fill="#E63946" />
      <rect x="60" y="212" width="28" height="40" fill="#3D405B" />
      <rect x="52" y="202" width="44" height="14" rx="6" fill="#FFD23F" />
      <circle cx="116" cy="284" r="13" fill="#FFF3B0" stroke="#FFD23F" stroke-width="5" />
      <path d="M112 326 L148 350 H100 Z" fill="#FFD23F" />
      <rect x="-78" y="318" width="190" height="12" fill="#B5172C" />
    </g>
    {@render wheel(ENGINE_X - 42, 27)}
    {@render wheel(ENGINE_X + 26, 19)}
    {@render wheel(ENGINE_X + 76, 19)}
  </g>
</svg>
