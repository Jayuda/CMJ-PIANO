<script lang="ts">
  import Icon from './Icon.svelte';
  import Mascot from './Mascot.svelte';
  import { HATS, MASCOTS, UI } from '../lib/i18n';
  import { totalStars } from '../lib/storage';
  import type { HatId, MascotId, PlayerProgress, Settings } from '../lib/types';

  let { progress, onChange, onClose }: { progress: PlayerProgress; onChange: (s: Settings) => void; onClose: () => void } = $props();
  const s = $derived(progress.settings);
  const t = $derived(UI[s.language]);
  const stars = $derived(totalStars(progress));

  function pickMascot(id: MascotId) {
    onChange({ ...s, selected_mascot: id });
  }

  function pickHat(id: HatId | null) {
    onChange({ ...s, equipped_hat: id });
  }
</script>

<div class="veil" role="presentation" onclick={(e) => e.target === e.currentTarget && onClose()}>
  <div class="modal" role="dialog" aria-modal="true" aria-label={t.closetTitle}>
    <header>
      <h2><Icon name="hat" size={26} /> {t.closetTitle}</h2>
      <span class="badge"><Icon name="star" size={18} /> {stars} {t.stars}</span>
    </header>

    <div class="mascots">
      {#each MASCOTS as m}
        <button class="mascot" class:active={s.selected_mascot === m.id} style={`--a: ${m.accent}`} onclick={() => pickMascot(m.id)}>
          <Mascot mascot={m.id} hat={s.equipped_hat} size={92} mood={s.selected_mascot === m.id ? 'happy' : 'idle'} />
          <strong>{m.name[s.language]}</strong>
        </button>
      {/each}
    </div>

    <div class="hats">
      <button class="hat" class:active={s.equipped_hat === null} onclick={() => pickHat(null)}>
        <Mascot mascot={s.selected_mascot} size={70} />
        <small>-</small>
      </button>
      {#each HATS as h}
        {@const open = progress.unlocked_hats.includes(h.id)}
        <button class="hat" class:active={s.equipped_hat === h.id} disabled={!open} onclick={() => pickHat(h.id)}>
          <span class:locked={!open}><Mascot mascot={s.selected_mascot} hat={h.id} size={70} /></span>
          {#if open}
            <small>{h.name[s.language]}</small>
          {:else}
            <small class="need"><Icon name="lock" size={14} /> {h.requiredStars} <Icon name="star" size={14} /></small>
          {/if}
        </button>
      {/each}
    </div>

    <button class="pill-btn primary done" onclick={onClose}><Icon name="check" size={20} /> {t.done}</button>
  </div>
</div>

<style>
  .veil {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: grid;
    place-items: center;
    padding: 18px;
    background: rgba(18, 44, 70, 0.4);
  }

  .modal {
    width: min(860px, 100%);
    max-height: 100%;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 20px 24px 24px;
    border-radius: 30px;
    background: #ffffff;
    animation: popIn 0.25s ease-out;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h2 {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    font-weight: 900;
  }

  .badge {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 14px;
    border-radius: 99px;
    background: #fff4cc;
    color: #a87400;
    font-weight: 900;
  }

  .mascots,
  .hats {
    display: grid;
    gap: 10px;
  }

  .mascots {
    grid-template-columns: repeat(5, 1fr);
  }

  .hats {
    grid-template-columns: repeat(7, 1fr);
  }

  .mascot,
  .hat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 8px 4px;
    border-radius: 20px;
    background: #f4f8fb;
    border: 3px solid transparent;
    font-weight: 900;
  }

  .mascot.active {
    border-color: var(--a);
    background: #ffffff;
  }

  .hat.active {
    border-color: #ffb703;
    background: #fffaf0;
  }

  .hat:disabled {
    cursor: default;
  }

  .locked {
    opacity: 0.35;
    filter: grayscale(1);
  }

  .hat small {
    font-size: 12px;
    text-align: center;
    color: var(--ink-soft);
  }

  .need {
    display: flex;
    align-items: center;
    gap: 3px;
  }

  .done {
    align-self: center;
    font-size: 18px;
  }

  @media (max-width: 760px) {
    .mascots {
      grid-template-columns: repeat(3, 1fr);
    }

    .hats {
      grid-template-columns: repeat(4, 1fr);
    }
  }
</style>
