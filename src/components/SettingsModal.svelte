<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from './Icon.svelte';
  import { UI } from '../lib/i18n';
  import { listInputs, mic, startMic } from '../lib/input/noteInput.svelte';
  import { midiName, spellMidi } from '../lib/music/theory';
  import type { Settings } from '../lib/types';

  interface Props {
    settings: Settings;
    onChange: (s: Settings) => void;
    onClose: () => void;
    onReset: () => void;
  }

  let { settings, onChange, onClose, onReset }: Props = $props();
  const t = $derived(UI[settings.language]);
  let devices = $state<string[]>([]);
  let resetArmed = $state(false);

  onMount(async () => {
    devices = await listInputs();
  });

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    onChange({ ...settings, [key]: value });
  }

  const meter = $derived(Math.max(0, Math.min(1, (Math.log10(Math.max(mic.level, 1e-5)) + 3.6) / 2.8)));
  // The sensitivity threshold drawn on the meter, matching the Rust gate (10^(-1.5 - 2.5 s)).
  const gate = $derived(Math.max(0, Math.min(1, (-1.5 - 2.5 * settings.mic_sensitivity + 3.6) / 2.8)));
</script>

<div class="veil" role="presentation" onclick={(e) => e.target === e.currentTarget && onClose()}>
  <div class="modal" role="dialog" aria-modal="true" aria-label={t.settings}>
    <header>
      <h2><Icon name="settings" size={26} /> {t.settings}</h2>
      <button class="pill-btn" onclick={onClose} aria-label={t.done}><Icon name="close" size={20} /></button>
    </header>

    <div class="body">
      <section class="mic-test">
        <h3><Icon name="mic" size={20} /> {t.microphone}</h3>
        {#if mic.status === 'on'}
          <p class="muted">{t.micTest}</p>
          <div class="tuner">
            <div class="big">{mic.midi !== null ? midiName(mic.midi, settings.note_names) + spellMidi(mic.midi).octave : '-'}</div>
            <div class="bar">
              <i style={`width: ${meter * 100}%`}></i>
              <b style={`left: ${gate * 100}%`}></b>
            </div>
            <small>{mic.midi !== null ? `${t.micHears}: ${midiName(mic.midi, 'letters')}${spellMidi(mic.midi).octave} / ${midiName(mic.midi, 'solfege')}` : t.micNothing}</small>
          </div>
        {:else if mic.status === 'starting'}
          <p>{t.micStarting}</p>
        {:else if mic.status === 'unavailable'}
          <p class="warn">{t.micUnavailable}</p>
        {:else}
          <p class="warn">{mic.status === 'error' ? `${t.micError}: ${mic.error}` : t.micOff}</p>
          <button class="pill-btn green" onclick={() => startMic(settings.mic_device, settings.mic_sensitivity)}><Icon name="mic" size={18} /> {t.micStart}</button>
        {/if}
        <p class="muted">{t.micHelp}</p>

        {#if devices.length}
          <label class="row">
            <span>{t.micDevice}</span>
            <select value={settings.mic_device ?? ''} onchange={(e) => set('mic_device', (e.currentTarget as HTMLSelectElement).value || null)}>
              <option value="">{t.micDefault}</option>
              {#each devices as d}
                <option value={d}>{d}</option>
              {/each}
            </select>
          </label>
        {/if}
        <label class="row slider">
          <span>{t.sensitivity}</span>
          <small>{t.quiet}</small>
          <input type="range" min="0" max="1" step="0.05" value={settings.mic_sensitivity} oninput={(e) => set('mic_sensitivity', Number((e.currentTarget as HTMLInputElement).value))} />
          <small>{t.sensitive}</small>
        </label>
        <label class="row check">
          <input type="checkbox" checked={settings.strict_octave} onchange={(e) => set('strict_octave', (e.currentTarget as HTMLInputElement).checked)} />
          <span>
            {t.strictOctave}
            <small>{t.strictOctaveHint}</small>
          </span>
        </label>
      </section>

      <section>
        <div class="row">
          <span><Icon name="globe" size={20} /> {t.language}</span>
          <div class="seg">
            <button class:active={settings.language === 'id'} onclick={() => set('language', 'id')}>Indonesia</button>
            <button class:active={settings.language === 'en'} onclick={() => set('language', 'en')}>English</button>
          </div>
        </div>
        <div class="row">
          <span><Icon name="note" size={20} /> {t.noteNames}</span>
          <div class="seg">
            <button class:active={settings.note_names === 'letters'} onclick={() => set('note_names', 'letters')}>{t.letters}</button>
            <button class:active={settings.note_names === 'solfege'} onclick={() => set('note_names', 'solfege')}>{t.solfege}</button>
          </div>
        </div>
        <div class="row">
          <span><Icon name={settings.sound_enabled ? 'speaker' : 'speakerOff'} size={20} /> {t.sound}</span>
          <div class="seg">
            <button class:active={settings.sound_enabled} onclick={() => set('sound_enabled', true)}>{t.on}</button>
            <button class:active={!settings.sound_enabled} onclick={() => set('sound_enabled', false)}>{t.off}</button>
          </div>
        </div>
        <div class="row">
          <span><Icon name="voice" size={20} /> {t.voice}</span>
          <div class="seg">
            <button class:active={settings.voice_enabled} onclick={() => set('voice_enabled', true)}>{t.on}</button>
            <button class:active={!settings.voice_enabled} onclick={() => set('voice_enabled', false)}>{t.off}</button>
          </div>
        </div>
        <p class="muted"><Icon name="keyboard" size={18} /> {t.keysHint}</p>
        <button class="pill-btn reset" class:armed={resetArmed} onclick={() => (resetArmed ? (onReset(), (resetArmed = false)) : (resetArmed = true))}>
          <Icon name="replay" size={18} /> {resetArmed ? t.resetConfirm : t.resetProgress}
        </button>
      </section>
    </div>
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
    display: flex;
    flex-direction: column;
    border-radius: 30px;
    background: #ffffff;
    box-shadow: var(--shadow-pop);
    animation: popIn 0.25s ease-out;
    overflow: hidden;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px 8px 24px;
  }

  h2,
  h3 {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    font-weight: 900;
  }

  h3 {
    font-size: 19px;
    margin-bottom: 8px;
  }

  .body {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 22px;
    padding: 8px 24px 24px;
    overflow-y: auto;
  }

  section {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .tuner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 14px;
    border-radius: 22px;
    background: #f1f7fc;
  }

  .big {
    font-size: 56px;
    font-weight: 900;
    color: #2f80ed;
    line-height: 1;
  }

  .bar {
    position: relative;
    width: 100%;
    height: 16px;
    border-radius: 99px;
    background: #dde8f1;
  }

  .bar i {
    display: block;
    height: 100%;
    border-radius: 99px;
    background: linear-gradient(90deg, #6fd394, #22a45d);
  }

  .bar b {
    position: absolute;
    top: -5px;
    width: 4px;
    height: 26px;
    border-radius: 2px;
    background: #f5a623;
  }

  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-weight: 800;
  }

  .row > span {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .slider input {
    flex: 1;
  }

  .check {
    justify-content: flex-start;
    align-items: flex-start;
  }

  .check input {
    width: 22px;
    height: 22px;
    margin-top: 2px;
  }

  .check span {
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
  }

  small,
  .muted {
    color: var(--ink-soft);
    font-weight: 700;
  }

  .muted {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: 14px;
  }

  .warn {
    margin: 0;
    font-weight: 800;
    color: #b45f06;
  }

  select {
    max-width: 220px;
    padding: 8px 10px;
    border-radius: 12px;
    border: 2px solid #d6e4f0;
    font: inherit;
  }

  .seg {
    display: flex;
    padding: 4px;
    border-radius: 99px;
    background: #eef4fa;
  }

  .seg button {
    padding: 7px 14px;
    border-radius: 99px;
    background: transparent;
    font-weight: 900;
    color: var(--ink-soft);
  }

  .seg button.active {
    background: #4d96ff;
    color: #ffffff;
  }

  .reset {
    align-self: flex-start;
    margin-top: 8px;
  }

  .reset.armed {
    background: #e63946;
    color: #ffffff;
  }

  @media (max-width: 760px) {
    .body {
      grid-template-columns: 1fr;
    }
  }
</style>
