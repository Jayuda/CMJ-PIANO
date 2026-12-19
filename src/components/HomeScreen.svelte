<script lang="ts">
  import Mascot from './Mascot.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import MicBadge from './MicBadge.svelte';
  import { UI } from '../lib/i18n';
  import { totalStars } from '../lib/storage';
  import type { PlayerProgress } from '../lib/types';

  interface Props {
    progress: PlayerProgress;
    onOpen: (name: 'training' | 'songs' | 'games') => void;
    onSettings: () => void;
    onCloset: () => void;
  }

  let { progress, onOpen, onSettings, onCloset }: Props = $props();
  const s = $derived(progress.settings);
  const t = $derived(UI[s.language]);

  const MENUS: { name: 'training' | 'songs' | 'games'; icon: IconName; color: string; dark: string }[] = [
    { name: 'training', icon: 'book', color: '#FFD23F', dark: '#E0A800' },
    { name: 'songs', icon: 'note', color: '#4D96FF', dark: '#2A6BD1' },
    { name: 'games', icon: 'game', color: '#FF6B8B', dark: '#D6436A' },
  ];
</script>

<div class="home">
  <header>
    <div class="brand">
      <img class="logo" src="/logo.webp" alt="" width="64" height="64" />
      <div>
        <h1>{t.appName}</h1>
        <p>{t.tagline}</p>
      </div>
    </div>
    <div class="tools">
      <span class="pill-btn stars"><Icon name="star" size={20} /> {totalStars(progress)}</span>
      <MicBadge language={s.language} names={s.note_names} onclick={onSettings} />
      <button class="pill-btn" onclick={onCloset} aria-label={t.closet}><Icon name="hat" /></button>
      <button class="pill-btn" onclick={onSettings} aria-label={t.settings}><Icon name="settings" /></button>
    </div>
  </header>

  <section class="menus">
    {#each MENUS as m, i}
      <button class="menu" style={`--c: ${m.color}; --d: ${m.dark}; animation-delay: ${i * 0.08}s`} onclick={() => onOpen(m.name)}>
        <span class="bubble"><Icon name={m.icon} size={64} stroke={2} /></span>
        <strong>{t[m.name]}</strong>
        <small>{t[`${m.name}Sub`]}</small>
      </button>
    {/each}
  </section>

  <div class="buddy">
    <Mascot mascot={s.selected_mascot} hat={s.equipped_hat} mood="happy" size={150} speech={t.tagline} />
  </div>
</div>

<style>
  .home {
    height: 100%;
    max-width: 1100px;
    margin: 0 auto;
    padding: 18px 24px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .logo {
    display: block;
    width: 64px;
    height: 64px;
    flex-shrink: 0;
    user-select: none;
    -webkit-user-drag: none;
  }

  h1 {
    margin: 0;
    font-size: 34px;
    font-weight: 900;
    letter-spacing: 0.5px;
  }

  .brand p {
    margin: 0;
    font-weight: 800;
    color: var(--ink-soft);
  }

  .tools {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .stars {
    color: #c98800;
  }

  .menus {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 22px;
    align-items: center;
  }

  .menu {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 30px 18px 26px;
    border-radius: 34px;
    background: #ffffff;
    border: 6px solid var(--c);
    box-shadow: 0 10px 0 var(--d), var(--shadow-pop);
    animation: popIn 0.4s ease-out both;
  }

  .menu:active:not(:disabled) {
    box-shadow: 0 3px 0 var(--d);
  }

  .bubble {
    display: grid;
    place-items: center;
    width: 120px;
    height: 120px;
    border-radius: 50%;
    background: var(--c);
    color: #ffffff;
    margin-bottom: 6px;
  }

  .menu strong {
    font-size: 32px;
    font-weight: 900;
    color: var(--ink);
  }

  .menu small {
    font-size: 16px;
    font-weight: 800;
    color: var(--ink-soft);
  }

  .buddy {
    display: flex;
    justify-content: center;
    padding-bottom: 6vh;
  }

  @media (max-width: 760px) {
    .menus {
      grid-template-columns: 1fr;
    }
  }
</style>
