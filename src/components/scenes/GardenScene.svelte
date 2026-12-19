<script lang="ts">
  import Buddy from './Buddy.svelte';
  import Cloud from './Cloud.svelte';
  import { chapterProgress, clamp01, wrap, type SceneProps } from '../../lib/storyEngine';

  let { s, mascot, hat, mood }: SceneProps = $props();

  const PLOTS = [270, 540, 810];
  const GROUND = 344;
  const grow = $derived(PLOTS.map((_, i) => chapterProgress(s, i)));
  // Glide to the next plot during the first bit of each chapter.
  const buddyX = $derived(
    PLOTS[0] - 130 + grow.slice(1).reduce((sum, g) => sum + clamp01(g * 8) * (PLOTS[1] - PLOTS[0]), 0)
  );
  const bloom = (g: number) => clamp01((g - 0.6) / 0.4);
  const pouring = $derived(s.speed > 0.05);
  const swing = (i: number) => Math.sin(s.time * 1.6 + i) * 2.5;
</script>

<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice">
  <rect width="1000" height="400" fill="#C4EEFB" />
  <g transform="translate(910 138)">
    <g transform={`rotate(${s.time * 10})`}>
      {#each Array.from({ length: 10 }) as _, i}
        <rect x="-4" y="-62" width="8" height="16" rx="4" fill="#FFD23F" transform={`rotate(${i * 36})`} />
      {/each}
    </g>
    <circle r="40" fill="#FFE066" />
    <path d="M-16 -4 Q-11 -12 -6 -4 M6 -4 Q11 -12 16 -4 M-12 10 Q0 22 12 10" stroke="#8A6A00" stroke-width="4" fill="none" stroke-linecap="round" />
  </g>
  <Cloud x={wrap(250, s.time * 6, 1300)} y={118} />
  <Cloud x={wrap(780, s.time * 6, 1300)} y={150} scale={0.75} />
  <path d="M0 300 Q240 236 500 292 T1000 270 V400 H0 Z" fill="#A5DDA0" />
  {#each Array.from({ length: 21 }) as _, i}
    <path d={`M${i * 50 + 4} 330 V276 L${i * 50 + 17} 262 L${i * 50 + 30} 276 V330 Z`} fill="#FFFFFF" />
  {/each}
  <rect y="290" width="1000" height="10" fill="#EAF4F4" />
  <rect y="324" width="1000" height="80" fill="#7CC67E" />

  {#each PLOTS as x, i}
    {@const g = grow[i]}
    <ellipse cx={x} cy={GROUND + 10} rx="82" ry="17" fill="#8B5E3C" />
    <ellipse cx={x} cy={GROUND + 6} rx="66" ry="11" fill="#A47148" />
    {#if g < 0.12}
      <ellipse cx={x} cy={GROUND} rx="9" ry="12" fill="#5E3B1E" />
    {:else}
      <g transform={`translate(${x} ${GROUND}) rotate(${swing(i)})`}>
        {#if i < 2}
          {@const h = g * (i === 0 ? 168 : 132)}
          <path d={`M0 0 Q${i ? -8 : 8} ${-h / 2} 0 ${-h}`} stroke="#3FA66B" stroke-width="10" fill="none" stroke-linecap="round" />
          <path d={`M0 ${-h * 0.3} q${40 * g} ${-34 * g} ${58 * g} ${-4 * g} q${-28 * g} ${20 * g} ${-58 * g} ${4 * g} Z`} fill="#52B97B" />
          <path d={`M0 ${-h * 0.45} q${-40 * g} ${-34 * g} ${-58 * g} ${-4 * g} q${28 * g} ${20 * g} ${58 * g} ${4 * g} Z`} fill="#52B97B" />
          <g transform={`translate(0 ${-h}) scale(${0.25 + bloom(g) * 0.85})`}>
            {#if i === 0}
              {#each Array.from({ length: 12 }) as _, p}
                <ellipse cy="-36" rx="11" ry="22" fill={p % 2 ? '#FFC300' : '#FFD60A'} transform={`rotate(${p * 30})`} />
              {/each}
              <circle r="28" fill="#8B5E3C" />
              <path d="M-13 -4 Q-9 -11 -5 -4 M5 -4 Q9 -11 13 -4 M-10 8 Q0 18 10 8" stroke="#FFF3C4" stroke-width="3.6" fill="none" stroke-linecap="round" />
            {:else}
              <path d="M-36 -44 L-18 -24 L0 -54 L18 -24 L36 -44 Q44 22 0 24 Q-44 22 -36 -44 Z" fill="#FF5D8F" />
              <path d="M0 -54 L18 -24 Q16 12 0 24 Q-16 12 -18 -24 Z" fill="#FF8FAB" />
              <path d="M-13 -6 Q-9 -13 -5 -6 M5 -6 Q9 -13 13 -6 M-8 5 Q0 13 8 5" stroke="#7A1F3D" stroke-width="3.2" fill="none" stroke-linecap="round" />
            {/if}
          </g>
        {:else}
          {@const h = g * 104}
          <path d={`M${-13 * g} 0 Q${-8 * g} ${-h / 2} ${-9 * g} ${-h} H${9 * g} Q${8 * g} ${-h / 2} ${13 * g} 0 Z`} fill="#9C6B43" />
          <g transform={`translate(0 ${-h - 28 * g}) scale(${0.2 + g * 0.8})`}>
            <circle cx="-42" cy="12" r="38" fill="#3FA66B" />
            <circle cx="42" cy="12" r="38" fill="#3FA66B" />
            <circle cy="-20" r="50" fill="#52B97B" />
            {#each [[-46, 8], [-14, -38], [24, -24], [44, 18], [-4, 10]] as [ax, ay], a}
              <g transform={`translate(${ax} ${ay}) scale(${clamp01(bloom(g) * 5 - a)})`}>
                <circle r="12" fill="#EF3E4A" />
                <circle cx="-4" cy="-4" r="3.4" fill="#FFFFFF" opacity="0.7" />
              </g>
            {/each}
          </g>
        {/if}
      </g>
    {/if}
    {#if g >= 1}
      {@const bx = x + Math.sin(s.time * 1.1 + i * 2) * 72}
      {@const by = 190 + Math.sin(s.time * 2.3 + i) * 22}
      {@const flap = 0.35 + Math.abs(Math.sin(s.time * 11 + i)) * 0.65}
      <g transform={`translate(${bx} ${by})`}>
        <g transform={`scale(${flap} 1)`} fill={['#9B5DE5', '#00BBF9', '#FF9F1C'][i]}>
          <ellipse cx="-13" cy="-7" rx="13" ry="11" /><ellipse cx="13" cy="-7" rx="13" ry="11" />
          <ellipse cx="-10" cy="9" rx="9" ry="8" /><ellipse cx="10" cy="9" rx="9" ry="8" />
        </g>
        <rect x="-2.5" y="-14" width="5" height="28" rx="2.5" fill="#3D405B" />
      </g>
    {/if}
  {/each}

  <g class:oops={s.oops}>
    <Buddy {mascot} {hat} {mood} x={buddyX} y={306} size={124} />
    <g transform={`translate(${buddyX + 58} 268) rotate(${pouring ? 24 : 0})`}>
      <path d="M-24 -18 H20 L24 24 H-28 Z" fill="#4D96FF" />
      <path d="M22 12 L56 -14 L62 -6 L24 24 Z" fill="#2A6BD1" />
      <ellipse cx="60" cy="-11" rx="6" ry="13" fill="#2A6BD1" transform="rotate(38 60 -11)" />
      <path d="M-20 -18 Q-2 -48 16 -18" stroke="#2A6BD1" stroke-width="7" fill="none" />
    </g>
    {#if pouring}
      {#each Array.from({ length: 9 }) as _, i}
        {@const p = (s.time * 1.9 + i / 9) % 1}
        <ellipse cx={buddyX + 118 + (i % 3) * 8 + p * 18} cy={280 + p * 62} rx="3.6" ry="6.5" fill="#3A9BDC" opacity={0.9 - p * 0.4} />
      {/each}
    {/if}
  </g>
</svg>
