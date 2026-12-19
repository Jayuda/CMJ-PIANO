<script lang="ts">
  import Buddy from './Buddy.svelte';
  import Cloud from './Cloud.svelte';
  import { clamp01, wrap, type SceneProps } from '../../lib/storyEngine';

  let { s, mascot, hat, mood }: SceneProps = $props();

  const DINO_X = 330;
  const GROUND = 342;
  const ROCK_GAP = 460;
  const mamaX = $derived(DINO_X + 270 + s.worldLength - s.distance);
  const rocks = $derived(
    Array.from({ length: 5 }, (_, i) => {
      const n = Math.floor((s.distance - 400) / ROCK_GAP) + i;
      return { n, world: n * ROCK_GAP + 240 };
    })
      // Keep the start and Mama's clearing free of rocks.
      .filter((r) => r.n >= 0 && r.world < s.worldLength - 320)
      .map((r) => ({ n: r.n, x: DINO_X + r.world - s.distance }))
  );
  // Leap over a rock while moving; if the child pauses on top of one, Dino simply stands on it.
  const lift = $derived(
    Math.max(
      0,
      ...rocks.map((r) => {
        const d = Math.abs(r.x - DINO_X);
        if (d >= 130) return 0;
        const arc = ((1 + Math.cos((d / 130) * Math.PI)) / 2) * 92 * clamp01(s.speed * 3);
        const standing = d < 62 ? 40 * Math.sqrt(1 - (d / 62) ** 2) : 0;
        return Math.max(arc, standing);
      })
    )
  );
  const sit = $derived(clamp01(1 - s.speed * 6) * 12);
  const step = $derived(Math.sin(s.distance / 22) * 22 * clamp01(s.speed * 4));
  const home = $derived(s.ratio > 0.985);
</script>

{#snippet dino(legA: number, legB: number, color: string, belly: string, happy: boolean)}
  <!-- Faces right, feet at y=0 -->
  <path d="M-52 -46 Q-112 -44 -128 -84 Q-100 -62 -46 -74 Z" fill={color} />
  <g transform={`rotate(${legA} -24 -30)`}><rect x="-36" y="-36" width="24" height="36" rx="10" fill={color} /></g>
  <g transform={`rotate(${legB} 24 -30)`}><rect x="12" y="-36" width="24" height="36" rx="10" fill={color} /></g>
  <ellipse cx="0" cy="-58" rx="62" ry="38" fill={color} />
  <ellipse cx="8" cy="-44" rx="42" ry="21" fill={belly} />
  <path d="M28 -66 Q42 -122 66 -134 L96 -108 Q72 -96 60 -50 Z" fill={color} />
  <ellipse cx="88" cy="-130" rx="36" ry="27" fill={color} />
  {#each [[-44, -90], [-16, -98], [12, -97]] as [px, py]}
    <path d={`M${px - 12} ${py + 8} L${px} ${py - 14} L${px + 12} ${py + 8} Z`} fill="#FF9F1C" />
  {/each}
  {#if happy}
    <path d="M82 -136 Q90 -146 98 -136" stroke="#1D2433" stroke-width="4.5" fill="none" stroke-linecap="round" />
  {:else}
    <circle cx="90" cy="-137" r="7" fill="#FFFFFF" />
    <circle cx="92" cy="-137" r="4" fill="#1D2433" />
  {/if}
  <path d="M94 -118 Q106 -112 116 -122" stroke="#1D2433" stroke-width="3.6" fill="none" stroke-linecap="round" />
  <circle cx="78" cy="-122" r="6" fill="#FF8FAB" opacity="0.7" />
{/snippet}

<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice">
  <rect width="1000" height="400" fill="#FFE8C7" />
  <circle cx="830" cy="132" r="42" fill="#FFC857" />
  {#each [120, 560, 980] as b, i}
    <Cloud x={wrap(b, s.distance * 0.05 + s.time * 4, 1400)} y={106 + (i % 2) * 30} scale={0.85} />
  {/each}

  <!-- Sleepy volcano drifts past in the middle of the story -->
  <g transform={`translate(${500 + (0.5 - s.ratio) * 1500} 0)`}>
    {#each [0, 1, 2] as i}
      {@const p = (s.time * 0.25 + i / 3) % 1}
      <circle cx={p * 46} cy={146 - p * 76} r={9 + p * 20} fill="#FFFFFF" opacity={(1 - p) * 0.8} />
    {/each}
    <path d="M-210 300 L-44 152 H44 L210 300 Z" fill="#B08968" />
    <path d="M-44 152 H44 L64 170 L38 192 L16 172 L-8 200 L-30 174 L-62 168 Z" fill="#FF7B54" />
    <path d="M-34 226 Q-24 236 -14 226 M14 226 Q24 236 34 226" stroke="#5E3B1E" stroke-width="5" fill="none" stroke-linecap="round" />
    <circle cy="246" r="6" fill="#5E3B1E" />
  </g>
  {#each [0, 1, 2, 3] as i}
    <ellipse cx={wrap(i * 430, s.distance * 0.22, 1720, 320)} cy="326" rx="290" ry={66 + (i % 2) * 20} fill={i % 2 ? '#A7D7A0' : '#93CB8C'} />
  {/each}
  {#each Array.from({ length: 6 }) as _, i}
    {@const x = wrap(i * 270, s.distance * 0.6, 1620)}
    <path d={`M${x - 6} 330 Q${x + 8} 266 ${x} 206 H${x + 12} Q${x + 20} 266 ${x + 10} 330 Z`} fill="#A47148" />
    {#each [-64, -28, 8, 44, 80] as r}
      <ellipse cx={x + 5} cy="178" rx="11" ry="38" fill={r % 8 ? '#3FA66B' : '#52B97B'} transform={`rotate(${r + Math.sin(s.time + i) * 3} ${x + 5} 206)`} />
    {/each}
  {/each}
  <rect y="322" width="1000" height="80" fill="#8CC97F" />
  <rect y={GROUND} width="1000" height="60" fill="#D9B382" />
  {#each Array.from({ length: 12 }) as _, i}
    <ellipse cx={wrap(i * 110, s.distance, 1320, 100)} cy={362 + (i % 3) * 13} rx="13" ry="4" fill="#C29A66" />
  {/each}

  {#each rocks as r (r.n)}
    <path d={`M${r.x - 56} ${GROUND + 8} Q${r.x - 50} ${GROUND - 34} ${r.x - 14} ${GROUND - 42} Q${r.x + 38} ${GROUND - 44} ${r.x + 56} ${GROUND + 8} Z`} fill="#8D99AE" />
    <path d={`M${r.x - 34} ${GROUND - 18} Q${r.x - 18} ${GROUND - 34} ${r.x + 4} ${GROUND - 32}`} stroke="#C5CEDA" stroke-width="6" fill="none" stroke-linecap="round" />
  {/each}

  <!-- Mama -->
  {#if mamaX < 1240}
    <g transform={`translate(${mamaX} ${GROUND + 6}) scale(-1.5 1.5)`}>
      {@render dino(0, 0, '#8E7CC3', '#D9D2E9', true)}
    </g>
  {/if}
  {#if home}
    {#each [0, 1, 2] as i}
      {@const p = (s.time * 0.5 + i / 3) % 1}
      <path d="M0 12 C-26 -8 -18 -28 0 -14 C18 -28 26 -8 0 12 Z" transform={`translate(${DINO_X + 120 + (i - 1) * 26} ${150 - p * 60}) scale(${1 - p * 0.4})`} fill="#FF5D8F" opacity={1 - p} />
    {/each}
  {/if}

  <ellipse cx={DINO_X} cy={GROUND + 8} rx={70 - lift * 0.2} ry="8" fill="#000" opacity="0.14" />
  <g class:oops={s.oops}>
    <g transform={`translate(${DINO_X} ${GROUND + 6 - lift + sit})`}>
      <Buddy {mascot} {hat} {mood} x={-14} y={-128} size={92} />
      {@render dino(step, -step, '#4CC38A', '#D8F3DC', home)}
    </g>
  </g>
</svg>
