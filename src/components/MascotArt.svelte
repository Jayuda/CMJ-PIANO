<svelte:options namespace="svg" />

<script lang="ts">
  import type { HatId, MascotId, MascotMood } from '../lib/types';

  interface Props {
    mascot: MascotId;
    hat?: HatId | null;
    mood?: MascotMood;
    /** Drawn inside a story scene: no ground shadow or sparkles. */
    inScene?: boolean;
  }

  let { mascot, hat = null, mood = 'idle', inScene = false }: Props = $props();

  const eyeY = $derived(mascot === 'frog' ? 54 : 82);
  const eyeL = $derived(mascot === 'frog' ? 62 : 70);
  const eyeR = $derived(mascot === 'frog' ? 118 : 110);
</script>

<!-- Hero Cape behind mascot -->
{#if hat === 'cape'}
  <path
    d="M42 104 Q24 156 36 172 L144 172 Q156 156 138 104 Z"
    fill="#EF233C"
    stroke="#B5172C"
    stroke-width="3"
  />
  <path d="M54 114 L48 164 L132 164 L126 114 Z" fill="#FF4D6D" opacity="0.45" />
{/if}

{#if !inScene}
  <!-- Shadow -->
  <ellipse cx="90" cy="166" rx="46" ry="9" fill="rgba(27,67,50,0.16)" />
{/if}

{#if mascot === 'keycap'}
  <!-- Kibo Keycap (from logo.webp) -->
  <!-- Sparkles -->
  <path d="M24 44 L27 36 L30 44 L38 47 L30 50 L27 58 L24 50 L16 47 Z" fill="#F6D04D" />
  <path d="M154 38 L156 32 L158 38 L164 40 L158 42 L156 48 L154 42 L148 40 Z" fill="#F6D04D" />
  <!-- Headphone Band -->
  <path
    d="M36 92 C36 28 144 28 144 92"
    fill="none"
    stroke="#FF7A3D"
    stroke-width="11"
    stroke-linecap="round"
  />
  <path
    d="M42 86 C44 36 136 36 138 86"
    fill="none"
    stroke="#3B82F6"
    stroke-width="4.5"
    stroke-linecap="round"
  />
  <!-- Left & Right Ear Cups -->
  <rect x="23" y="70" width="22" height="44" rx="11" fill="#3B82F6" stroke="#2563EB" stroke-width="2.5" />
  <rect x="19" y="76" width="14" height="32" rx="7" fill="#FF7A3D" />
  <circle cx="26" cy="92" r="4.5" fill="#F6D04D" />
  <rect x="135" y="70" width="22" height="44" rx="11" fill="#3B82F6" stroke="#2563EB" stroke-width="2.5" />
  <rect x="147" y="76" width="14" height="32" rx="7" fill="#FF7A3D" />
  <circle cx="154" cy="92" r="4.5" fill="#F6D04D" />
  <!-- 3D Keycap Base (bevel) -->
  <rect x="38" y="46" width="104" height="106" rx="28" fill="#E4D2B5" stroke="#CBB492" stroke-width="3" />
  <!-- 3D Keycap Top Face -->
  <rect x="44" y="44" width="92" height="84" rx="23" fill="#FFF7E8" stroke="#EFE1C8" stroke-width="2.5" />
  <!-- Cute Little Keycap Feet/Hands -->
  <ellipse cx="62" cy="153" rx="12" ry="7" fill="#D4BE9B" />
  <ellipse cx="118" cy="153" rx="12" ry="7" fill="#D4BE9B" />
{:else if mascot === 'monkey'}
  <!-- Momo Monkey -->
  <path d="M132 138 Q166 132 162 102 Q158 88 146 95" fill="none" stroke="#9C5727" stroke-width="10" stroke-linecap="round" />
  <ellipse cx="90" cy="134" rx="34" ry="30" fill="#A65E2E" />
  <ellipse cx="90" cy="136" rx="21" ry="20" fill="#F8D2A4" />
  <!-- Ears -->
  <circle cx="40" cy="82" r="20" fill="#A65E2E" />
  <circle cx="40" cy="82" r="11" fill="#F8D2A4" />
  <circle cx="140" cy="82" r="20" fill="#A65E2E" />
  <circle cx="140" cy="82" r="11" fill="#F8D2A4" />
  <!-- Head -->
  <circle cx="90" cy="84" r="46" fill="#A65E2E" />
  <path d="M84 39 Q90 25 99 36 Q93 42 84 39 Z" fill="#84461E" />
  <!-- Face Mask -->
  <circle cx="72" cy="78" r="22" fill="#F8D2A4" />
  <circle cx="108" cy="78" r="22" fill="#F8D2A4" />
  <ellipse cx="90" cy="100" rx="31" ry="22" fill="#F8D2A4" />
  <!-- Paws -->
  <ellipse cx="56" cy="130" rx="11" ry="9" fill="#A65E2E" />
  <ellipse cx="124" cy="130" rx="11" ry="9" fill="#A65E2E" />
{:else if mascot === 'panda'}
  <!-- Pipo Panda -->
  <ellipse cx="90" cy="134" rx="36" ry="30" fill="#2B2D42" />
  <ellipse cx="90" cy="134" rx="24" ry="22" fill="#FFFFFF" />
  <circle cx="52" cy="48" r="18" fill="#2B2D42" />
  <circle cx="128" cy="48" r="18" fill="#2B2D42" />
  <circle cx="90" cy="86" r="47" fill="#FFFFFF" stroke="#E2ECE9" stroke-width="3" />
  <!-- Eye patches -->
  <ellipse cx="68" cy="84" rx="16" ry="13" transform="rotate(-18 68 84)" fill="#2B2D42" />
  <ellipse cx="112" cy="84" rx="16" ry="13" transform="rotate(18 112 84)" fill="#2B2D42" />
  <!-- Paws -->
  <ellipse cx="52" cy="132" rx="12" ry="10" fill="#2B2D42" />
  <ellipse cx="128" cy="132" rx="12" ry="10" fill="#2B2D42" />
{:else if mascot === 'frog'}
  <!-- Kiko Frog -->
  <ellipse cx="90" cy="134" rx="36" ry="29" fill="#52B788" />
  <ellipse cx="90" cy="136" rx="24" ry="19" fill="#D8F3DC" />
  <!-- Big frog eye bumps -->
  <circle cx="62" cy="54" r="22" fill="#52B788" />
  <circle cx="118" cy="54" r="22" fill="#52B788" />
  <ellipse cx="90" cy="90" rx="50" ry="38" fill="#52B788" />
  <ellipse cx="90" cy="104" rx="36" ry="18" fill="#B7E4C7" opacity="0.65" />
  <!-- Webbed feet -->
  <ellipse cx="56" cy="158" rx="14" ry="7" fill="#40916C" />
  <ellipse cx="124" cy="158" rx="14" ry="7" fill="#40916C" />
{:else}
  <!-- Bubu Elephant -->
  <ellipse cx="34" cy="86" rx="28" ry="36" fill="#8ECAE6" />
  <ellipse cx="36" cy="88" rx="17" ry="24" fill="#FFCAD4" />
  <ellipse cx="146" cy="86" rx="28" ry="36" fill="#8ECAE6" />
  <ellipse cx="144" cy="88" rx="17" ry="24" fill="#FFCAD4" />
  <ellipse cx="90" cy="136" rx="36" ry="28" fill="#8ECAE6" />
  <ellipse cx="90" cy="138" rx="22" ry="19" fill="#CDEEFB" />
  <circle cx="90" cy="84" r="45" fill="#8ECAE6" />
  <!-- Cute curly trunk -->
  <path
    d="M84 94 Q88 122 104 118 Q112 115 107 108"
    fill="none"
    stroke="#6CB4D8"
    stroke-width="13"
    stroke-linecap="round"
  />
{/if}

<!-- Expressive Eyes (positioned cleanly per mascot) -->
{#if mood === 'happy' || mood === 'excited'}
  <!-- Joyful smiling arc eyes -->
  <path
    d={`M${eyeL - 9} ${eyeY + 3} Q${eyeL} ${eyeY - 10} ${eyeL + 9} ${eyeY + 3}`}
    fill="none"
    stroke={mascot === 'panda' ? '#FFFFFF' : '#242936'}
    stroke-width="4.5"
    stroke-linecap="round"
  />
  <path
    d={`M${eyeR - 9} ${eyeY + 3} Q${eyeR} ${eyeY - 10} ${eyeR + 9} ${eyeY + 3}`}
    fill="none"
    stroke={mascot === 'panda' ? '#FFFFFF' : '#242936'}
    stroke-width="4.5"
    stroke-linecap="round"
  />
{:else}
  <circle cx={eyeL} cy={eyeY} r={mascot === 'frog' ? 12 : 9} fill={mascot === 'panda' ? '#FFFFFF' : '#242936'} />
  <circle cx={eyeR} cy={eyeY} r={mascot === 'frog' ? 12 : 9} fill={mascot === 'panda' ? '#FFFFFF' : '#242936'} />
  {#if mascot === 'panda'}
    <circle cx={eyeL} cy={eyeY} r="5.5" fill="#1B1F2A" />
    <circle cx={eyeR} cy={eyeY} r="5.5" fill="#1B1F2A" />
  {/if}
  <circle cx={eyeL - 3} cy={eyeY - 3} r="3" fill="#FFFFFF" />
  <circle cx={eyeR - 3} cy={eyeY - 3} r="3" fill="#FFFFFF" />
{/if}

<!-- Rosy Cheeks -->
<ellipse cx="56" cy="96" rx="9" ry="5.5" fill="#FF8FAB" opacity="0.65" />
<ellipse cx="124" cy="96" rx="9" ry="5.5" fill="#FF8FAB" opacity="0.65" />

<!-- Nose & Mouth -->
{#if mascot !== 'elephant'}
  {#if mascot === 'panda'}
    <ellipse cx="90" cy="95" rx="6" ry="4" fill="#2B2D42" />
  {:else if mascot === 'monkey'}
    <ellipse cx="90" cy="94" rx="5.5" ry="3.5" fill="#7F421D" />
  {/if}
  {#if mood === 'oops'}
    <circle cx="90" cy="107" r="5" fill="#E76F51" />
  {:else if mood === 'excited'}
    <path d="M74 101 Q90 121 106 101 Z" fill="#FF5D8F" stroke="#5A2A27" stroke-width="2.5" />
  {:else}
    <path d="M76 102 Q90 114 104 102" fill="none" stroke="#3D2618" stroke-width="3.8" stroke-linecap="round" />
  {/if}
{/if}

<!-- Wearable Reward Accessories -->
{#if hat === 'crown'}
  <path
    d="M64 44 L69 20 L82 34 L90 14 L98 34 L111 20 L116 44 Z"
    fill="#FFD166"
    stroke="#E09F1F"
    stroke-width="3"
    stroke-linejoin="round"
  />
  <circle cx="90" cy="34" r="3.5" fill="#EF476F" />
{:else if hat === 'explorer'}
  <ellipse cx="90" cy="44" rx="44" ry="10" fill="#D4A373" stroke="#9C6644" stroke-width="3" />
  <path d="M62 42 Q66 18 90 18 Q114 18 118 42 Z" fill="#E6BE8A" stroke="#9C6644" stroke-width="3" />
  <rect x="64" y="34" width="52" height="7" rx="3" fill="#2A9D8F" />
{:else if hat === 'party'}
  <polygon points="90,8 65,44 115,44" fill="#9B5DE5" stroke="#6930C3" stroke-width="3" stroke-linejoin="round" />
  <circle cx="90" cy="8" r="7" fill="#FEE440" />
  <circle cx="84" cy="30" r="4" fill="#F15BB5" />
  <circle cx="98" cy="36" r="4" fill="#00F5D4" />
{:else if hat === 'bowtie'}
  <polygon points="90,122 70,112 70,132" fill="#FF595E" stroke="#C92A37" stroke-width="2" />
  <polygon points="90,122 110,112 110,132" fill="#FF595E" stroke="#C92A37" stroke-width="2" />
  <circle cx="90" cy="122" r="5.5" fill="#FFCA3A" />
{:else if hat === 'glasses'}
  <rect x={eyeL - 16} y={eyeY - 11} width="32" height="22" rx="7" fill="#1D3557" opacity="0.88" stroke="#FFD166" stroke-width="3" />
  <rect x={eyeR - 16} y={eyeY - 11} width="32" height="22" rx="7" fill="#1D3557" opacity="0.88" stroke="#FFD166" stroke-width="3" />
  <line x1={eyeL + 16} y1={eyeY} x2={eyeR - 16} y2={eyeY} stroke="#FFD166" stroke-width="3.5" />
{/if}

<!-- Excited Sparkles -->
{#if mood === 'excited' && !inScene}
  <path transform="translate(26 34) scale(1.1)" d="M0 -10 L2.9 -3.1 L10 -3.1 L4.3 1.6 L6.2 9 L0 4.6 L-6.2 9 L-4.3 1.6 L-10 -3.1 L-2.9 -3.1 Z" fill="#FFD23F" />
  <path transform="translate(152 32) scale(1.3)" d="M0 -10 L2.9 -3.1 L10 -3.1 L4.3 1.6 L6.2 9 L0 4.6 L-6.2 9 L-4.3 1.6 L-10 -3.1 L-2.9 -3.1 Z" fill="#FFB703" />
  <path transform="translate(14 58) scale(0.6)" d="M0 -10 L2.9 -3.1 L10 -3.1 L4.3 1.6 L6.2 9 L0 4.6 L-6.2 9 L-4.3 1.6 L-10 -3.1 L-2.9 -3.1 Z" fill="#FF8FAB" />
{/if}
