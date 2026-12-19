<script lang="ts">
  import Icon from './Icon.svelte';
  import TopBar from './TopBar.svelte';
  import { UI } from '../lib/i18n';
  import type { PlayerProgress, Song } from '../lib/types';

  interface Props {
    progress: PlayerProgress;
    songs: Song[];
    onBack: () => void;
    onPlay: (s: Song) => void;
    onAdd: () => void;
    onDelete: (id: string) => void;
  }

  let { progress, songs, onBack, onPlay, onAdd, onDelete }: Props = $props();
  const lang = $derived(progress.settings.language);
  const t = $derived(UI[lang]);
  const groups = $derived([
    ...([1, 2, 3] as const).map((level) => ({ title: `${t.level} ${level}: ${t.levelNames[level - 1]}`, songs: songs.filter((s) => !s.custom && s.level === level), custom: false })),
    { title: t.mySongs, songs: songs.filter((s) => s.custom), custom: true },
  ]);
  let confirmDelete = $state<string | null>(null);
</script>

<div class="screen">
  <TopBar title={t.songs} subtitle={t.songsSub} settings={progress.settings} {onBack}>
    <button class="pill-btn green" onclick={onAdd}><Icon name="plus" size={20} /> {t.addSong}</button>
  </TopBar>

  <div class="list">
    {#each groups as g}
      {#if g.songs.length || g.custom}
        <h3>{g.title}</h3>
        <div class="grid">
          {#each g.songs as song (song.id)}
            {@const stars = progress.results[song.id]?.stars ?? 0}
            <div class="card" style={`--c: ${song.color}`}>
              <button class="main" onclick={() => onPlay(song)}>
                <span class="disc"><Icon name="note" size={34} /></span>
                <span class="text">
                  <strong>{song.title[lang]}</strong>
                  <small>{song.origin[lang]}</small>
                </span>
                <span class="stars">
                  {#each [1, 2, 3] as k}
                    <span class:earned={stars >= k}><Icon name="star" size={16} /></span>
                  {/each}
                </span>
              </button>
              {#if song.custom}
                <button
                  class="del"
                  class:sure={confirmDelete === song.id}
                  aria-label={t.delete}
                  onclick={() => (confirmDelete === song.id ? onDelete(song.id) : (confirmDelete = song.id))}
                >
                  <Icon name="trash" size={18} />
                  {#if confirmDelete === song.id}<span>{t.delete}?</span>{/if}
                </button>
              {/if}
            </div>
          {/each}
          {#if g.custom}
            <button class="card add" onclick={onAdd}>
              <Icon name="plus" size={30} />
              <span>{t.addSongTitle}</span>
            </button>
          {/if}
        </div>
      {/if}
    {/each}
  </div>
</div>

<style>
  .screen {
    height: 100%;
    max-width: 1100px;
    margin: 0 auto;
    padding: 14px 22px 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .list {
    flex: 1;
    overflow-y: auto;
    padding-bottom: 24vh;
  }

  h3 {
    margin: 14px 4px 10px;
    font-size: 19px;
    font-weight: 900;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    grid-auto-rows: max-content;
    gap: 14px;
  }

  .card {
    position: relative;
    display: flex;
    border-radius: 24px;
    background: #ffffff;
    border: 4px solid color-mix(in srgb, var(--c, #8aa9c2) 40%, #ffffff);
    box-shadow: var(--shadow-soft);
  }

  .main {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px;
    background: transparent;
    text-align: left;
  }

  .disc {
    display: grid;
    place-items: center;
    width: 58px;
    height: 58px;
    border-radius: 18px;
    background: var(--c);
    color: #ffffff;
    flex-shrink: 0;
  }

  .text {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .text strong {
    font-size: 17px;
    font-weight: 900;
    line-height: 1.2;
  }

  .text small {
    font-weight: 800;
    color: var(--ink-soft);
  }

  .stars {
    display: flex;
    flex-direction: column;
    color: #d5dee8;
  }

  .stars .earned {
    color: #ffb703;
  }

  .del {
    position: absolute;
    top: -10px;
    right: -10px;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 8px;
    border-radius: 99px;
    background: #ffffff;
    color: #8aa9c2;
    box-shadow: var(--shadow-soft);
    font-weight: 900;
  }

  .del.sure {
    background: #e63946;
    color: #ffffff;
  }

  .add {
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 18px;
    border-style: dashed;
    color: var(--ink-soft);
    font-weight: 900;
    font-size: 16px;
  }
</style>
