<script lang="ts">
  import Icon from './Icon.svelte';
  import TopBar from './TopBar.svelte';
  import GameScene from './scenes/GameScene.svelte';
  import { UI } from '../lib/i18n';
  import { GAMES, type GameDef } from '../lib/games/games';
  import { previewState } from '../lib/storyEngine';
  import type { PlayerProgress } from '../lib/types';

  let { progress, onBack, onPlay }: { progress: PlayerProgress; onBack: () => void; onPlay: (g: GameDef) => void } = $props();
  const s = $derived(progress.settings);
  const t = $derived(UI[s.language]);
  const preview = { ...previewState(), tokens: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C', 'D'], text: 'E' };
</script>

<div class="screen">
  <TopBar title={t.games} subtitle={t.gamesSub} settings={s} {onBack} />

  <div class="grid">
    {#each GAMES as game (game.id)}
      {@const stars = progress.results[game.id]?.stars ?? 0}
      <button class="card" style={`--c: ${game.color}`} onclick={() => onPlay(game)}>
        <div class="thumb">
          <GameScene scene={game.scene} s={preview} mascot={s.selected_mascot} hat={s.equipped_hat} mood="happy" />
        </div>
        <div class="info">
          <strong>{game.title[s.language]}</strong>
          <small>{game.subtitle[s.language]}</small>
        </div>
        <span class="stars">
          {#each [1, 2, 3] as k}
            <span class:earned={stars >= k}><Icon name="star" size={16} /></span>
          {/each}
        </span>
      </button>
    {/each}
  </div>
</div>

<style>
  .screen {
    height: 100%;
    max-width: 1140px;
    margin: 0 auto;
    padding: 14px 22px 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .grid {
    flex: 1;
    overflow-y: auto;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    grid-auto-rows: max-content;
    gap: 16px;
    padding: 4px 4px 24vh;
  }

  .card {
    display: flex;
    flex-direction: column;
    border-radius: 26px;
    overflow: hidden;
    background: #ffffff;
    border: 5px solid var(--c);
    box-shadow: var(--shadow-soft);
    text-align: left;
  }

  .thumb {
    height: 140px;
    pointer-events: none;
  }

  .info {
    display: flex;
    flex-direction: column;
    padding: 10px 14px 4px;
  }

  .info strong {
    font-size: 19px;
    font-weight: 900;
  }

  .info small {
    font-weight: 800;
    color: var(--ink-soft);
  }

  .stars {
    display: flex;
    gap: 2px;
    padding: 2px 14px 12px;
    color: #d5dee8;
  }

  .stars .earned {
    color: #ffb703;
  }
</style>
