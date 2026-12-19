<script lang="ts">
  import Buddy from './Buddy.svelte';
  import Cloud from './Cloud.svelte';
  import Critter, { type CritterKind } from './Critter.svelte';
  import { chapterProgress, clamp01, wrap, type SceneProps } from '../../lib/storyEngine';

  let { s, mascot, hat, mood }: SceneProps = $props();

  const HOUSES: { x: number; wall: string; roof: string; kind: CritterKind }[] = [
    { x: 390, wall: '#FFE5B4', roof: '#E76F51', kind: 'bunny' },
    { x: 640, wall: '#CDE7F0', roof: '#457B9D', kind: 'cat' },
    { x: 890, wall: '#E2D4F7', roof: '#7C5CE0', kind: 'bear' },
  ];
  const put = $derived(HOUSES.map((_, i) => chapterProgress(s, i)));
  const target = $derived(put.findIndex((p) => p < 1));
  // Stay left so rescued friends remain in view; only the water reaches further.
  const truckX = $derived(124 + put.slice(1).reduce((sum, p) => sum + clamp01(p * 8) * 22, 0));
  const spraying = $derived(s.speed > 0.05);
  const nozzle = $derived({ x: truckX + 92, y: 252 });
</script>

<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice">
  <rect width="1000" height="400" fill="#B5E3F5" />
  <Cloud x={wrap(160, s.time * 6, 1300)} y={112} />
  <Cloud x={wrap(760, s.time * 6, 1300)} y={104} scale={0.8} />
  {#each [0, 130, 250, 420, 560, 700, 860] as x, i}
    <rect {x} y={170 + (i % 3) * 22} width="112" height="200" rx="6" fill={i % 2 ? '#9FC9DC' : '#8DBBD1'} />
  {/each}

  {#each HOUSES as h, i}
    {@const fire = 1 - put[i]}
    <rect x={h.x - 82} y="190" width="164" height="154" rx="6" fill={h.wall} />
    <path d={`M${h.x - 100} 198 L${h.x} 122 L${h.x + 100} 198 Z`} fill={h.roof} />
    <rect x={h.x - 70} y="286" width="38" height="58" rx="6" fill="#9C6B43" />
    <circle cx={h.x - 40} cy="316" r="3.4" fill="#FFD23F" />
    <rect x={h.x - 22} y="212" width="84" height="76" rx="10" fill="#4A5D73" />
    <clipPath id={`fire-window-${i}`}><rect x={h.x - 22} y="162" width="84" height="126" rx="10" /></clipPath>
    <g clip-path={`url(#fire-window-${i})`}>
      <Critter kind={h.kind} x={h.x + 20} y={252 - (fire === 0 ? Math.abs(Math.sin(s.time * 5)) * 9 : 0)} scale={0.9} happy={fire === 0} />
    </g>
    <rect x={h.x - 28} y="282" width="96" height="11" rx="5" fill="#FFFFFF" />

    {#if fire > 0}
      <!-- Smoke -->
      {#each [0, 1, 2] as k}
        {@const p = (s.time * 0.45 + k / 3) % 1}
        <circle cx={h.x + 50 + Math.sin(k * 3 + s.time) * 12} cy={160 - p * 110} r={(10 + p * 22) * (0.4 + fire * 0.6)} fill="#6C757D" opacity={(1 - p) * 0.45 * fire} />
      {/each}
      {#each [[-58, 204, 0.8], [66, 200, 1], [4, 148, 0.75]] as [fx, fy, size], k}
        {@const f = size * fire * (1 + Math.sin(s.time * 11 + k * 2) * 0.1)}
        <g transform={`translate(${h.x + fx} ${fy}) scale(${f})`}>
          <path d="M0 18 Q-34 10 -24 -22 Q-16 -10 -12 -18 Q-12 -46 6 -60 Q4 -38 18 -28 Q22 -36 20 -42 Q42 -8 22 12 Q12 20 0 18 Z" fill="#FF6B1A" />
          <path d="M0 16 Q-18 10 -12 -10 Q-4 -2 0 -26 Q14 -10 14 2 Q12 16 0 16 Z" fill="#FFD23F" />
        </g>
      {/each}
    {:else}
      <path d={`M${h.x + 82} 176 c-16 -14 -12 -28 0 -22 c12 -6 16 8 0 22 Z`} fill="#FF5D8F" transform={`translate(0 ${Math.sin(s.time * 3) * 5})`} />
    {/if}
  {/each}

  <rect y="340" width="1000" height="60" fill="#6C757D" />
  <rect y="336" width="1000" height="9" fill="#CED4DA" />
  {#each [20, 180, 340, 500, 660, 820, 980] as x}
    <rect x={x - 40} y="384" width="70" height="6" rx="3" fill="#FFFFFF" opacity="0.8" />
  {/each}

  <!-- Water -->
  {#if spraying && target >= 0}
    {@const tx = HOUSES[target].x + 10}
    {@const mx = (nozzle.x + tx) / 2}
    <path d={`M${nozzle.x} ${nozzle.y} Q${mx} 104 ${tx} 200`} stroke="#4CC3EA" stroke-width={8 + s.speed * 12} fill="none" stroke-linecap="round" opacity="0.75" />
    <path d={`M${nozzle.x} ${nozzle.y} Q${mx} 104 ${tx} 200`} stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="20 22" stroke-dashoffset={-s.time * 320} opacity="0.85" />
    {#each [0, 1, 2, 3, 4, 5] as i}
      {@const p = (s.time * 2.4 + i / 6) % 1}
      <circle cx={tx + Math.cos(i * 1.05) * 50 * p} cy={200 + Math.sin(i * 1.05) * 34 * p} r={7 * (1 - p) + 2} fill="#BFEFFF" />
    {/each}
  {/if}

  <!-- Truck -->
  <g class:oops={s.oops}>
    <Buddy {mascot} {hat} {mood} x={truckX + 34} y={258} size={108} />
    <g transform={`translate(${truckX} 0)`}>
      <rect x="-112" y="290" width="206" height="66" rx="12" fill="#E63946" />
      <rect x="-112" y="324" width="206" height="11" fill="#FFFFFF" />
      <path d="M-112 296 V262 Q-110 250 -98 250 H-40 V296 Z" fill="#E63946" />
      <rect x="-100" y="260" width="48" height="32" rx="6" fill="#CBEFFF" />
      <rect x="-92" y="240" width="26" height="12" rx="6" fill={Math.sin(s.time * 9) > 0 ? '#4D96FF' : '#FF5D6C'} />
      <path d="M62 290 L92 252" stroke="#3D405B" stroke-width="12" stroke-linecap="round" />
      <path d="M86 260 L98 244" stroke="#FFD23F" stroke-width="15" stroke-linecap="round" />
      {#each [-72, 52] as wx}
        <circle cx={wx} cy="358" r="21" fill="#2B2D42" />
        <circle cx={wx} cy="358" r="9" fill="#EDF2F4" />
      {/each}
    </g>
  </g>
</svg>
