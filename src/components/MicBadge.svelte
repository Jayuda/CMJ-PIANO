<script lang="ts">
  import Icon from './Icon.svelte';
  import { mic } from '../lib/input/noteInput.svelte';
  import { midiName, type NoteNames } from '../lib/music/theory';
  import { UI } from '../lib/i18n';
  import type { Language } from '../lib/types';

  let { language, names, onclick }: { language: Language; names: NoteNames; onclick?: () => void } = $props();
  const t = $derived(UI[language]);
  // Loudness as a 0..1 meter, on a log scale (quiet rooms are about 0.001).
  const meter = $derived(Math.max(0, Math.min(1, (Math.log10(Math.max(mic.level, 1e-5)) + 3.6) / 2.8)));
  const title = $derived(
    mic.status === 'on' ? mic.device : mic.status === 'starting' ? t.micStarting : mic.status === 'error' ? `${t.micError}: ${mic.error}` : t.micUnavailable
  );
</script>

<button class="mic pill-btn" class:on={mic.status === 'on'} class:bad={mic.status === 'error' || mic.status === 'unavailable'} {title} {onclick}>
  <Icon name={mic.status === 'on' || mic.status === 'starting' ? 'mic' : 'micOff'} size={20} />
  {#if mic.status === 'on'}
    <span class="meter"><i style={`width: ${meter * 100}%`}></i></span>
    <span class="heard">{mic.midi !== null ? midiName(mic.midi, names) : ''}</span>
  {/if}
</button>

<style>
  .mic {
    gap: 8px;
    padding: 8px 14px;
    min-width: 54px;
  }

  .mic.on {
    color: #1f7a3d;
  }

  .mic.bad {
    color: #b45f06;
  }

  .meter {
    width: 54px;
    height: 10px;
    border-radius: 99px;
    background: #e3edf5;
    overflow: hidden;
  }

  .meter i {
    display: block;
    height: 100%;
    border-radius: 99px;
    background: linear-gradient(90deg, #6fd394, #22a45d);
    transition: width 0.08s linear;
  }

  .heard {
    min-width: 28px;
    font-size: 15px;
    font-weight: 900;
    text-align: left;
  }
</style>
