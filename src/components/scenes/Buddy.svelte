<svelte:options namespace="svg" />

<script lang="ts">
  import MascotArt from '../MascotArt.svelte';
  import type { HatId, MascotId, MascotMood } from '../../lib/types';

  interface Props {
    mascot: MascotId;
    hat: HatId | null;
    mood: MascotMood;
    x: number;
    y: number;
    size: number;
  }

  let { mascot, hat, mood, x, y, size }: Props = $props();
</script>

<!-- The player's mascot, placed by its centre point. -->
<svg x={x - size / 2} y={y - size / 2} width={size} height={size} viewBox="0 0 180 180" overflow="visible">
  <MascotArt {mascot} {hat} {mood} inScene />
</svg>
