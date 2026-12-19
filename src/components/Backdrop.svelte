<script lang="ts">
  import { GLYPHS } from '../lib/music/glyphs';

  // Notes drifting across the sky: x%, y%, size, colour, float delay.
  const NOTES = [
    [8, 18, 3.2, '#FF8FAB', 0],
    [22, 8, 2.4, '#FFD23F', 1.4],
    [78, 14, 3.0, '#4D96FF', 0.7],
    [90, 30, 2.2, '#52B788', 2.1],
    [60, 6, 2.0, '#A066E0', 3.0],
    [40, 22, 1.8, '#F78C35', 1.0],
  ] as const;
</script>

<div class="backdrop" aria-hidden="true">
  <svg class="sky" viewBox="0 0 100 100" preserveAspectRatio="none">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8FD3F4" />
        <stop offset="0.6" stop-color="#C9ECFB" />
        <stop offset="1" stop-color="#F3E9FF" />
      </linearGradient>
    </defs>
    <rect width="100" height="100" fill="url(#sky)" />
  </svg>

  {#each NOTES as [x, y, size, color, delay]}
    <svg class="float" style={`left:${x}%; top:${y}%; width:${size}rem; animation-delay:${delay}s`} viewBox="-0.5 -4.2 2.6 5.2">
      <path d={GLYPHS.noteheadBlack.d} fill={color} />
      <rect x="1.06" y="-3.6" width="0.14" height="3.5" fill={color} />
      <path d={GLYPHS.flag8thUp.d} transform="translate(1.06 -3.6)" fill={color} />
    </svg>
  {/each}

  <!-- Rolling hills with a keyboard stripe along the bottom -->
  <svg class="ground" viewBox="0 0 1000 180" preserveAspectRatio="none">
    <path d="M0 80 Q160 20 330 70 T660 60 T1000 70 V180 H0 Z" fill="#B9E8C8" />
    <path d="M0 110 Q200 60 420 104 T800 96 T1000 104 V180 H0 Z" fill="#8FD6A5" />
    <rect y="140" width="1000" height="40" fill="#FFFFFF" />
    {#each Array.from({ length: 40 }) as _, i}
      <rect x={i * 25} y="140" width="1.6" height="40" fill="#C9D6E3" />
      {#if ![2, 6].includes(i % 7)}
        <rect x={i * 25 + 17} y="140" width="14" height="24" rx="2" fill="#2B2D42" />
      {/if}
    {/each}
  </svg>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .sky {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .float {
    position: absolute;
    opacity: 0.55;
    animation: drift 7s ease-in-out infinite;
  }

  .ground {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 22vh;
  }

  @keyframes drift {
    0%, 100% { transform: translateY(0) rotate(-6deg); }
    50% { transform: translateY(-18px) rotate(6deg); }
  }
</style>
