<script lang="ts">
  interface Props {
    active: boolean;
  }

  let { active }: Props = $props();

  const PIECES = Array.from({ length: 28 }, (_, i) => ({
    id: i,
    left: `${(i * 37) % 100}%`,
    delay: `${(i % 7) * 0.08}s`,
    duration: `${1.5 + (i % 4) * 0.35}s`,
    color: ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#9B5DE5', '#FF8FAB'][i % 6],
    size: 10 + (i % 3) * 4,
  }));
</script>

{#if active}
  <div class="confetti-layer" aria-hidden="true">
    {#each PIECES as p (p.id)}
      <span
        class="piece"
        style={`left:${p.left};animation-delay:${p.delay};animation-duration:${p.duration};background:${p.color};width:${p.size}px;height:${p.size}px;`}
      ></span>
    {/each}
  </div>
{/if}

<style>
  .confetti-layer {
    position: fixed;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 60;
  }

  .piece {
    position: absolute;
    top: -16px;
    border-radius: 4px;
    animation: confettiFall linear forwards;
  }

  @keyframes confettiFall {
    0% {
      transform: translateY(0) rotate(0deg);
      opacity: 1;
    }
    100% {
      transform: translateY(105vh) rotate(540deg);
      opacity: 0;
    }
  }
</style>
