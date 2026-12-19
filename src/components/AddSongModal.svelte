<script lang="ts">
  import Icon from './Icon.svelte';
  import Staff from './Staff.svelte';
  import { UI } from '../lib/i18n';
  import { ANGKA_EXAMPLE } from '../lib/music/songs';
  import { parseScore, targetsOf } from '../lib/music/score';
  import type { CustomSong, Settings } from '../lib/types';

  let { settings, onSave, onClose }: { settings: Settings; onSave: (s: CustomSong) => void; onClose: () => void } = $props();
  const t = $derived(UI[settings.language]);

  let title = $state('');
  let angka = $state(ANGKA_EXAMPLE);
  let doNote = $state('C4');
  let time = $state('4/4');
  let tempo = $state(90);
  let lyrics = $state('');
  let saving = $state(false);

  const DO_NOTES = ['C4', 'D4', 'Eb4', 'E4', 'F4', 'G4', 'A4', 'Bb3', 'A3', 'G3'];
  const TIMES = ['4/4', '3/4', '2/4', '6/8'];

  const parsed = $derived.by(() => {
    try {
      const [a, b] = time.split('/').map(Number) as [number, number];
      const score = parseScore({ angka, doNote, time: [a, b], tempo, lyrics: lyrics.trim() || undefined });
      if (!targetsOf(score).length) return { score: null, error: '' };
      return { score, error: '' };
    } catch (e) {
      return { score: null, error: (e as Error).message };
    }
  });

  async function save() {
    if (!parsed.score || !title.trim()) return;
    saving = true;
    const [a, b] = time.split('/').map(Number) as [number, number];
    try {
      onSave({
        id: `custom-${Date.now().toString(36)}`,
        title: title.trim().slice(0, 80),
        angka: angka.trim(),
        do_note: doNote,
        time: [a, b],
        tempo,
        lyrics: lyrics.trim(),
      });
    } finally {
      saving = false;
    }
  }
</script>

<div class="veil" role="presentation" onclick={(e) => e.target === e.currentTarget && onClose()}>
  <div class="modal" role="dialog" aria-modal="true" aria-label={t.addSongTitle}>
    <header>
      <h2><Icon name="note" size={26} /> {t.addSongTitle}</h2>
      <button class="pill-btn" onclick={onClose} aria-label={t.cancel}><Icon name="close" size={20} /></button>
    </header>

    <div class="form">
      <label class="wide">
        <span>{t.songTitle}</span>
        <input bind:value={title} maxlength="80" placeholder="Bintang Kecil" />
      </label>
      <label>
        <span>{t.doNote}</span>
        <select bind:value={doNote}>
          {#each DO_NOTES as n}<option value={n}>{n.replace(/\d/, '')} ({n})</option>{/each}
        </select>
      </label>
      <label>
        <span>{t.timeSig}</span>
        <select bind:value={time}>
          {#each TIMES as ts}<option value={ts}>{ts}</option>{/each}
        </select>
      </label>
      <label>
        <span>{t.tempo}</span>
        <input type="number" min="40" max="200" bind:value={tempo} />
      </label>
      <label class="wide">
        <span>Not angka</span>
        <textarea bind:value={angka} rows="4" spellcheck="false"></textarea>
        <small>{t.angkaHelp}</small>
      </label>
      <label class="wide">
        <span>{t.lyricsOptional}</span>
        <textarea bind:value={lyrics} rows="2"></textarea>
      </label>
    </div>

    <div class="preview">
      <span class="tag">{t.preview}</span>
      {#if parsed.score}
        <Staff score={parsed.score} names={settings.note_names} follow={false} space={12} />
      {:else if parsed.error}
        <p class="error">{parsed.error}</p>
      {/if}
    </div>

    <div class="buttons">
      <button class="pill-btn" onclick={onClose}>{t.cancel}</button>
      <button class="pill-btn primary" onclick={save} disabled={!parsed.score || !title.trim() || saving}><Icon name="check" size={18} /> {t.save}</button>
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
    width: min(900px, 100%);
    max-height: 100%;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px 24px 22px;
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

  .form {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-weight: 800;
  }

  .wide {
    grid-column: 1 / -1;
  }

  input,
  select,
  textarea {
    padding: 9px 12px;
    border-radius: 14px;
    border: 2px solid #d6e4f0;
    font: inherit;
    font-weight: 700;
    color: var(--ink);
    user-select: text;
    -webkit-user-select: text;
  }

  textarea {
    font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
    font-size: 17px;
    resize: vertical;
  }

  small {
    color: var(--ink-soft);
    font-weight: 700;
    line-height: 1.4;
  }

  .preview {
    padding: 8px;
    border-radius: 18px;
    background: #f4f8fb;
    overflow-x: auto;
  }

  .tag {
    font-size: 13px;
    font-weight: 900;
    color: var(--ink-soft);
  }

  .error {
    margin: 6px;
    font-weight: 800;
    color: #b45f06;
  }

  .buttons {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }
</style>
