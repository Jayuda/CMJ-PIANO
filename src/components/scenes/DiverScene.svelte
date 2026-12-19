<script lang="ts">
  import Buddy from './Buddy.svelte';
  import { clamp01, mixStops, wrap, type SceneProps } from '../../lib/storyEngine';

  let { s, mascot, hat, mood }: SceneProps = $props();

  const sea = $derived(mixStops([[84, 205, 232], [34, 150, 205], [22, 96, 165], [20, 60, 120]], s.ratio));
  const dx = $derived(500 + Math.sin(s.time * 0.9) * 26);
  const dy = $derived(224 + Math.sin(s.time * 1.8) * 7);
  const tilt = $derived(Math.sin(s.time * 0.9) * 5 + s.speed * 8);
  const bedY = $derived(330 + (s.worldLength - s.distance));
  const open = $derived(clamp01((s.ratio - 0.97) / 0.03));
  const dark = $derived(clamp01((s.ratio - 0.55) / 0.3));
  const at = (f: number) => 230 - s.distance + f * s.worldLength;
  const FISH = ['#FF9F1C', '#FF5D8F', '#FFD23F', '#9BF6C3', '#C8B6FF', '#FF7B54'];
</script>

<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice">
  <rect width="1000" height="400" fill={sea} />
  {#each [180, 420, 700] as x, i}
    <path d={`M${x} 0 H${x + 70} L${x - 40 + i * 12} 400 H${x - 190 + i * 12} Z`} fill="#FFFFFF" opacity={0.13 * (1 - dark)} />
  {/each}

  <!-- Surface and boat -->
  {#if s.distance < 420}
    <g transform={`translate(0 ${-s.distance})`}>
      <path d="M0 0 H1000 V122 Q875 108 750 122 T500 122 T250 122 T0 122 Z" fill="#D7F3FD" />
      <path d="M0 122 Q125 136 250 122 T500 122 T750 122 T1000 122" stroke="#FFFFFF" stroke-width="7" fill="none" />
      <path d="M640 92 H840 L806 146 H676 Z" fill="#E76F51" />
      <rect x="730" y="22" width="8" height="72" fill="#9C6B43" />
      <path d="M742 26 L802 80 H742 Z" fill="#FFFFFF" />
    </g>
  {/if}

  {#each FISH as color, i}
    {@const dir = i % 2 ? 1 : -1}
    {@const x = dir === 1 ? 1000 - wrap(i * 190, s.time * (40 + i * 7), 1250) : wrap(i * 190, s.time * (40 + i * 7), 1250)}
    {@const y = wrap(i * 83, s.distance * 0.7, 520, 60) + Math.sin(s.time * 2 + i) * 8}
    <g transform={`translate(${x} ${y}) scale(${dir * (0.8 + (i % 3) * 0.2)} ${0.8 + (i % 3) * 0.2})`}>
      <path d={`M-22 0 L-44 ${-15 + Math.sin(s.time * 10 + i) * 4} V${15 + Math.sin(s.time * 10 + i) * 4} Z`} fill={color} />
      <ellipse rx="28" ry="18" fill={color} />
      <path d="M-4 -16 Q4 0 -4 16" stroke="#FFFFFF" stroke-width="5" fill="none" opacity="0.7" />
      <circle cx="14" cy="-4" r="5" fill="#FFFFFF" />
      <circle cx="15.5" cy="-4" r="2.6" fill="#1D2433" />
    </g>
  {/each}

  <!-- Turtle guide -->
  <g transform={`translate(${250 + Math.sin(s.time * 0.7) * 30} ${at(0.46)})`}>
    <g transform={`rotate(${Math.sin(s.time * 3) * 14} 26 20)`}><ellipse cx="34" cy="32" rx="12" ry="26" fill="#74C69D" transform="rotate(-34 34 32)" /></g>
    <g transform={`rotate(${Math.sin(s.time * 3) * 14} -30 20)`}><ellipse cx="-38" cy="28" rx="9" ry="20" fill="#74C69D" transform="rotate(34 -38 28)" /></g>
    <circle cx="66" cy="-8" r="21" fill="#74C69D" />
    <ellipse rx="54" ry="36" fill="#2D8A5F" />
    <path d="M-20 -18 L0 -28 L20 -18 L20 8 L0 18 L-20 8 Z" fill="#52B788" />
    <circle cx="73" cy="-12" r="4" fill="#1D2433" />
    <path d="M70 0 Q76 5 82 -1" stroke="#1D2433" stroke-width="3" fill="none" stroke-linecap="round" />
  </g>

  <!-- Glowing jellyfish -->
  {#each [[760, 0.72, '#FFADEB'], [220, 0.8, '#B8C0FF'], [830, 0.9, '#9BF6FF']] as [x, f, c], i}
    <g transform={`translate(${x} ${at(Number(f)) + Math.sin(s.time * 1.6 + i) * 12})`}>
      <circle r="58" fill={String(c)} opacity={0.12 + dark * 0.14} />
      {#each [-20, -7, 7, 20] as lx}
        <path d={`M${lx} 8 q${Math.sin(s.time * 3 + lx) * 9} 22 0 44`} stroke={String(c)} stroke-width="6" fill="none" stroke-linecap="round" opacity="0.85" />
      {/each}
      <path d="M-34 10 Q-34 -34 0 -34 Q34 -34 34 10 Q17 20 0 10 Q-17 20 -34 10 Z" fill={String(c)} />
      <circle cx="-10" cy="-6" r="3.5" fill="#1D2433" />
      <circle cx="10" cy="-6" r="3.5" fill="#1D2433" />
      <path d="M-5 2 Q0 7 5 2" stroke="#1D2433" stroke-width="2.6" fill="none" />
    </g>
  {/each}

  <!-- Seabed with the chest -->
  {#if bedY < 520}
    <g transform={`translate(0 ${bedY})`}>
      <path d="M0 20 Q200 -10 420 14 T1000 4 V500 H0 Z" fill="#F2D6A2" />
      {#each [[90, '#FF5D8F'], [190, '#FF9F1C'], [845, '#C77DFF'], [935, '#FF5D8F']] as [x, c]}
        <path d={`M${x} 24 V-36 M${x} -6 L${Number(x) - 24} -34 M${x} -14 L${Number(x) + 24} -44`} stroke={String(c)} stroke-width="14" stroke-linecap="round" fill="none" />
      {/each}
      <g transform="translate(690 4)">
        {#if open > 0}
          <ellipse cy="-40" rx={130 * open} ry={74 * open} fill="#FFF3B0" opacity="0.45" />
          {#each [-40, -14, 14, 40] as sx, i}
            <path
              d="M0 -13 L4 -4 L13 -4 L6 2 L8 11 L0 6 L-8 11 L-6 2 L-13 -4 L-4 -4 Z"
              transform={`translate(${sx * (1 + open * 0.6)} ${-42 - open * (30 + (i % 2) * 20) + Math.sin(s.time * 3 + i) * 5}) scale(${open * 1.2})`}
              fill="#FFD23F"
            />
          {/each}
        {/if}
        <rect x="-60" y="-42" width="120" height="54" rx="8" fill="#9C6B43" />
        <g transform={`rotate(${-open * 34} -60 -42)`}>
          <path d="M-62 -40 V-50 Q-60 -78 0 -78 Q60 -78 62 -50 V-40 Z" fill="#B5804F" />
          <rect x="-62" y="-48" width="124" height="9" fill="#FFD23F" />
        </g>
        <rect x="-10" y="-44" width="20" height="24" rx="5" fill="#FFD23F" />
        <circle cy="-33" r="4" fill="#7F4F24" />
      </g>
    </g>
  {/if}

  <!-- Diver -->
  {#each [0, 1, 2, 3, 4] as i}
    {@const p = (s.time * 0.5 + i / 5) % 1}
    <circle cx={dx + 46 + Math.sin(s.time * 3 + i * 2) * 10} cy={dy - 40 - p * 170} r={4 + (i % 3) * 3} fill="none" stroke="#FFFFFF" stroke-width="3" opacity={(1 - p) * 0.8} />
  {/each}
  <g class:oops={s.oops}>
    <g transform={`rotate(${tilt} ${dx} ${dy})`}>
      <rect x={dx - 74} y={dy - 18} width="30" height="66" rx="13" fill="#FFD23F" />
      {#each [-20, 20] as fx, i}
        <path
          d="M-9 0 H9 L18 34 H-18 Z"
          transform={`translate(${dx + fx} ${dy + 52}) rotate(${Math.sin(s.time * (4 + s.speed * 9) + i * Math.PI) * (8 + s.speed * 18)})`}
          fill="#EF476F"
        />
      {/each}
      <Buddy {mascot} {hat} {mood} x={dx} y={dy} size={124} />
      <circle cx={dx} cy={dy - 8} r="56" fill="#D7F3FD" opacity="0.24" stroke="#FFFFFF" stroke-width="5" />
      <path d={`M${dx - 34} ${dy - 34} Q${dx - 22} ${dy - 50} ${dx - 6} ${dy - 52}`} stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.8" />
    </g>
  </g>
</svg>
