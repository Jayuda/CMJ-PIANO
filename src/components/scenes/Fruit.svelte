<svelte:options namespace="svg" />

<script lang="ts">
  let { kind, x, y, scale = 1, rotate = 0 }: { kind: number; x: number; y: number; scale?: number; rotate?: number } =
    $props();
  const k = $derived(kind % 9);
</script>

<g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
  {#if k === 0}
    <path d="M0 -20 Q-30 -34 -32 0 Q-28 34 0 28 Q28 34 32 0 Q30 -34 0 -20 Z" fill="#EF3E4A" />
    <path d="M0 -20 Q0 -34 8 -38" stroke="#7F4F24" stroke-width="5" fill="none" stroke-linecap="round" />
    <path d="M4 -28 Q18 -42 28 -30 Q16 -22 4 -28 Z" fill="#52B788" />
    <ellipse cx="-16" cy="-6" rx="5" ry="9" fill="#FFF" opacity="0.5" />
  {:else if k === 1}
    <circle r="31" fill="#FF9F1C" />
    <circle cx="-11" cy="-10" r="7" fill="#FFF" opacity="0.4" />
    <path d="M0 -30 Q14 -46 26 -34 Q14 -24 0 -30 Z" fill="#40916C" />
  {:else if k === 2}
    <path d="M-34 -8 A34 34 0 0 0 34 -8 Z" fill="#2D9D5A" transform="scale(1.15)" />
    <path d="M-30 -8 A30 30 0 0 0 30 -8 Z" fill="#FF5D6C" transform="scale(1.08)" />
    <path d="M-14 2 v6 M0 6 v6 M14 2 v6" stroke="#3D1F1F" stroke-width="4" stroke-linecap="round" />
  {:else if k === 3}
    {#each [[-16, -10], [0, -12], [16, -10], [-9, 4], [9, 4], [0, 18]] as [cx, cy]}
      <circle {cx} {cy} r="12" fill="#8E5BD6" />
      <circle cx={cx - 4} cy={cy - 4} r="3" fill="#FFF" opacity="0.5" />
    {/each}
    <path d="M0 -22 V-36" stroke="#7F4F24" stroke-width="5" stroke-linecap="round" />
  {:else if k === 4}
    <path d="M0 -38 Q15 -34 14 -14 Q36 6 24 24 Q0 40 -24 24 Q-36 6 -14 -14 Q-15 -34 0 -38 Z" fill="#B5D94C" />
    <ellipse cx="-12" cy="10" rx="5" ry="9" fill="#FFF" opacity="0.45" />
  {:else if k === 5}
    <path d="M-34 -16 Q-22 24 22 18 Q38 14 36 4 Q4 10 -20 -22 Z" fill="#FFD93D" stroke="#E0A800" stroke-width="3" stroke-linejoin="round" />
    <circle cx="36" cy="8" r="4" fill="#7F4F24" />
  {:else if k === 6}
    <path d="M6 -30 Q38 -26 34 6 Q28 34 -4 32 Q-34 28 -32 2 Q-26 -30 6 -30 Z" fill="#FFB02E" />
    <path d="M6 -30 Q38 -26 34 6 Q18 -2 6 -30 Z" fill="#FF6F59" />
    <path d="M4 -28 Q20 -46 34 -34 Q22 -22 4 -28 Z" fill="#40916C" />
    <ellipse cx="-14" cy="-4" rx="5" ry="9" fill="#FFF" opacity="0.45" />
  {:else if k === 7}
    <circle r="32" fill="#8B5E3C" />
    <circle r="27" fill="#8ED14B" />
    <ellipse rx="9" ry="8" fill="#F4FBD8" />
    {#each Array.from({ length: 10 }) as _, i}
      <ellipse cy="-14" rx="1.8" ry="3.6" fill="#2B2D42" transform={`rotate(${i * 36})`} />
    {/each}
  {:else}
    <circle cy="2" r="29" fill="#7B2D6B" />
    <path d="M0 -20 Q-22 -34 -24 -20 Q-14 -10 0 -18 Q14 -10 24 -20 Q22 -34 0 -20 Z" fill="#52B788" />
    <path d="M0 -22 V-38" stroke="#7F4F24" stroke-width="6" stroke-linecap="round" />
    <circle cx="-11" cy="-2" r="6" fill="#FFF" opacity="0.35" />
  {/if}
</g>
