<script lang="ts">
  import ConfettiBurst from './ConfettiBurst.svelte';
  import Icon from './Icon.svelte';
  import Mascot from './Mascot.svelte';
  import { HATS, UI } from '../lib/i18n';
  import type { HatId, Settings, Summary } from '../lib/types';

  interface Props {
    summary: Summary;
    hats: HatId[];
    settings: Settings;
    hasNext: boolean;
    onBack: () => void;
    onReplay: () => void;
    onNext: () => void;
  }

  let { summary, hats, settings, hasNext, onBack, onReplay, onNext }: Props = $props();
  const t = $derived(UI[settings.language]);
  const headline = $derived(summary.stars === 3 ? t.greatJob : summary.stars === 2 ? t.wellDone : t.niceTry);
</script>

<ConfettiBurst active={summary.stars >= 2} />

<div class="veil">
  <div class="modal" role="dialog" aria-modal="true" aria-label={headline}>
    <Mascot mascot={settings.selected_mascot} hat={hats[0] ?? settings.equipped_hat} mood="excited" size={130} />
    <h2>{headline}</h2>
    <div class="stars">
      {#each [1, 2, 3] as k}
        <span class:earned={summary.stars >= k} style={`animation-delay: ${k * 0.15}s`}><Icon name="star" size={58} /></span>
      {/each}
    </div>
    <div class="stats">
      <div><small>{t.accuracy}</small><strong>{summary.accuracy}%</strong></div>
      <div><small>{t.mistakes}</small><strong>{summary.mistakes}</strong></div>
      <div><small>{t.streak}</small><strong>{summary.bestStreak}</strong></div>
    </div>
    {#if hats.length}
      <div class="hat">
        <Icon name="hat" size={22} />
        <strong>{t.newHat}</strong>
        <span>{hats.map((h) => HATS.find((x) => x.id === h)?.name[settings.language]).join(', ')}</span>
      </div>
    {/if}
    <div class="buttons">
      <button class="pill-btn" onclick={onBack}><Icon name="back" size={18} /> {t.back}</button>
      <button class="pill-btn green" onclick={onReplay}><Icon name="replay" size={18} /> {t.playAgain}</button>
      {#if hasNext}
        <button class="pill-btn primary" onclick={onNext}>{t.next} <Icon name="next" size={18} /></button>
      {/if}
    </div>
  </div>
</div>

<style>
  .veil {
    position: fixed;
    inset: 0;
    z-index: 30;
    display: grid;
    place-items: center;
    padding: 18px;
    background: rgba(18, 44, 70, 0.45);
  }

  .modal {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    width: min(520px, 100%);
    padding: 22px 26px 26px;
    border-radius: 32px;
    background: #ffffff;
    border: 6px solid #ffd23f;
    animation: popIn 0.3s ease-out;
  }

  h2 {
    margin: 0;
    font-size: 32px;
    font-weight: 900;
  }

  .stars {
    display: flex;
    gap: 6px;
    color: #dfe7ef;
  }

  .stars span {
    animation: popIn 0.4s ease-out both;
  }

  .stars .earned {
    color: #ffb703;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    width: 100%;
  }

  .stats div {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 10px;
    border-radius: 18px;
    background: #f1f7fc;
  }

  .stats small {
    font-weight: 800;
    color: var(--ink-soft);
  }

  .stats strong {
    font-size: 26px;
    font-weight: 900;
  }

  .hat {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border-radius: 99px;
    background: #fff4cc;
    color: #8a5a00;
  }

  .buttons {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    justify-content: center;
    margin-top: 6px;
  }
</style>
