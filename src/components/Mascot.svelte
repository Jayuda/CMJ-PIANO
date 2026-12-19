<script lang="ts">
  import MascotArt from './MascotArt.svelte';
  import type { HatId, MascotId, MascotMood } from '../lib/types';

  interface Props {
    mascot: MascotId;
    hat?: HatId | null;
    mood?: MascotMood;
    size?: number;
    speech?: string | null;
  }

  let { mascot, hat = null, mood = 'idle', size = 148, speech = null }: Props = $props();
</script>

<div class="mascot-wrap" style={`--size: ${size}px`}>
  {#if speech}
    <div class="speech-bubble" class:oops={mood === 'oops'}>
      {speech}
    </div>
  {/if}

  <div class={`mascot-stage mood-${mood}`}>
    <svg viewBox="0 0 180 180" width={size} height={size} role="img" aria-label={mascot}>
      <MascotArt {mascot} {hat} {mood} />
    </svg>
  </div>
</div>

<style>
  .mascot-wrap {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
  }

  .speech-bubble {
    position: absolute;
    bottom: calc(100% - 4px);
    white-space: nowrap;
    background: #ffffff;
    color: var(--ink);
    font-weight: 800;
    font-size: 14px;
    padding: 7px 14px;
    border-radius: 999px;
    box-shadow: 0 8px 20px rgba(39, 48, 67, 0.14);
    border: 2px solid #ffe066;
    animation: popIn 0.25s ease-out;
    z-index: 4;
  }

  .speech-bubble.oops {
    border-color: #ffb4a2;
    background: #fff5f2;
  }

  .mascot-stage {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transform-origin: bottom center;
  }

  .mood-idle {
    animation: floatSlow 3.2s ease-in-out infinite;
  }

  .mood-happy {
    animation: mascotBounce 0.46s ease-out;
  }

  .mood-excited {
    animation: mascotExcited 0.72s ease-in-out;
  }

  .mood-oops {
    animation: mascotOops 0.4s ease-in-out;
  }
</style>
