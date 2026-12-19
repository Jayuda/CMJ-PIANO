<svelte:options namespace="svg" />

<script lang="ts">
  let { x, y, scale = 1, opacity = 0.92 }: { x: number; y: number; scale?: number; opacity?: number } = $props();
</script>

<g transform={`translate(${x} ${y}) scale(${scale})`} fill="#FFFFFF" {opacity}>
  <ellipse cx="0" cy="0" rx="52" ry="20" />
  <circle cx="-18" cy="-14" r="20" />
  <circle cx="14" cy="-20" r="26" />
</g>
