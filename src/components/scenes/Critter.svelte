<svelte:options namespace="svg" />

<script lang="ts">
  export type CritterKind = 'bunny' | 'bear' | 'chick' | 'cat';

  interface Props {
    kind: CritterKind;
    x: number;
    y: number;
    scale?: number;
    happy?: boolean;
  }

  let { kind, x, y, scale = 1, happy = false }: Props = $props();

  const COLORS: Record<CritterKind, [string, string]> = {
    bunny: ['#F8F4F0', '#FFB5C5'],
    bear: ['#B07D4F', '#E9C59B'],
    chick: ['#FFD94A', '#FF9F1C'],
    cat: ['#F7A44C', '#FFE0BA'],
  };
  const main = $derived(COLORS[kind][0]);
  const accent = $derived(COLORS[kind][1]);
</script>

<!-- Head-and-shoulders friend, about 60px tall, centred on the face. -->
<g transform={`translate(${x} ${y}) scale(${scale})`}>
  <ellipse cx="0" cy="34" rx="20" ry="18" fill={main} />
  {#if kind === 'bunny'}
    <ellipse cx="-10" cy="-34" rx="7" ry="20" fill={main} />
    <ellipse cx="10" cy="-34" rx="7" ry="20" fill={main} />
    <ellipse cx="-10" cy="-33" rx="3.5" ry="14" fill={accent} />
    <ellipse cx="10" cy="-33" rx="3.5" ry="14" fill={accent} />
  {:else if kind === 'bear'}
    <circle cx="-19" cy="-18" r="9" fill={main} />
    <circle cx="19" cy="-18" r="9" fill={main} />
    <circle cx="-19" cy="-18" r="4.5" fill={accent} />
    <circle cx="19" cy="-18" r="4.5" fill={accent} />
  {:else if kind === 'cat'}
    <path d="M-25 -6 L-22 -34 L-5 -20 Z M25 -6 L22 -34 L5 -20 Z" fill={main} />
  {:else}
    <path d="M-4 -24 Q-8 -38 0 -36 Q8 -38 4 -24 Z" fill={main} />
  {/if}
  <circle r="25" fill={main} />
  {#if kind === 'bear' || kind === 'cat'}
    <ellipse cx="0" cy="8" rx="13" ry="9" fill={accent} />
  {/if}
  {#if happy}
    <path d="M-14 -2 Q-9 -10 -4 -2 M4 -2 Q9 -10 14 -2" fill="none" stroke="#242936" stroke-width="3" stroke-linecap="round" />
  {:else}
    <circle cx="-9" cy="-4" r="3.6" fill="#242936" />
    <circle cx="9" cy="-4" r="3.6" fill="#242936" />
  {/if}
  {#if kind === 'chick'}
    <path d="M-6 3 L6 3 L0 11 Z" fill={accent} />
  {:else}
    <ellipse cx="0" cy="4" rx="3.5" ry="2.5" fill="#5A3A2E" />
    <path d="M-6 9 Q0 15 6 9" fill="none" stroke="#5A3A2E" stroke-width="2.4" stroke-linecap="round" />
  {/if}
  <circle cx="-17" cy="5" r="4" fill="#FF8FAB" opacity="0.6" />
  <circle cx="17" cy="5" r="4" fill="#FF8FAB" opacity="0.6" />
</g>
