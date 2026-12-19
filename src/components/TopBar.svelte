<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import MicBadge from './MicBadge.svelte';
  import { UI } from '../lib/i18n';
  import type { Settings } from '../lib/types';

  interface Props {
    title: string;
    subtitle?: string;
    settings: Settings;
    onBack: () => void;
    children?: Snippet;
  }

  let { title, subtitle, settings, onBack, children }: Props = $props();
</script>

<header class="top">
  <button class="pill-btn" onclick={onBack}>
    <Icon name="back" size={20} />
    <span>{UI[settings.language].back}</span>
  </button>
  <div class="titles">
    <h2>{title}</h2>
    {#if subtitle}<small>{subtitle}</small>{/if}
  </div>
  <div class="extra">{@render children?.()}</div>
  <MicBadge language={settings.language} names={settings.note_names} />
</header>

<style>
  .top {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-shrink: 0;
  }

  .titles {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  h2 {
    margin: 0;
    font-size: 24px;
    font-weight: 900;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  small {
    font-size: 14px;
    font-weight: 800;
    color: var(--ink-soft);
  }

  .extra {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    min-width: 0;
  }
</style>
