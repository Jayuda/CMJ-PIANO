import { invoke } from '@tauri-apps/api/core';
import { HATS } from './i18n';
import type { CustomSong, HatId, PlayerProgress, SaveOutcome, Settings } from './types';

const LOCAL_KEY = 'cmj-piano-progress-v1';

export function defaultSettings(): Settings {
  return {
    selected_mascot: 'keycap',
    equipped_hat: null,
    language: 'id',
    sound_enabled: true,
    voice_enabled: true,
    note_names: 'letters',
    mic_device: null,
    mic_sensitivity: 0.5,
    strict_octave: false,
  };
}

export function defaultProgress(): PlayerProgress {
  return { settings: defaultSettings(), unlocked_hats: [], results: {}, custom_songs: [] };
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function totalStars(progress: PlayerProgress): number {
  return Object.values(progress.results).reduce((sum, r) => sum + (r.stars || 0), 0);
}

function normalise(p: Partial<PlayerProgress> | null | undefined): PlayerProgress {
  const d = defaultProgress();
  return {
    settings: { ...d.settings, ...(p?.settings ?? {}) },
    unlocked_hats: p?.unlocked_hats ?? [],
    results: p?.results ?? {},
    custom_songs: p?.custom_songs ?? [],
  };
}

// Browser fallback (vite dev without Tauri): the same rules as src-tauri/src/state.rs.
function readLocal(): PlayerProgress {
  try {
    return normalise(JSON.parse(window.localStorage.getItem(LOCAL_KEY) ?? 'null'));
  } catch {
    return defaultProgress();
  }
}

function writeLocal(p: PlayerProgress) {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(p));
  } catch {
    // storage full or disabled: progress just isn't kept
  }
}

export async function loadProgress(): Promise<PlayerProgress> {
  if (isTauriRuntime()) return normalise(await invoke<PlayerProgress>('load_progress'));
  return readLocal();
}

export async function saveResult(id: string, stars: number, accuracy: number): Promise<SaveOutcome> {
  if (isTauriRuntime()) {
    const out = await invoke<SaveOutcome>('save_result', { id, stars, accuracy });
    return { ...out, progress: normalise(out.progress) };
  }
  const p = readLocal();
  const prev = p.results[id] ?? { stars: 0, best_accuracy: 0, completed_count: 0 };
  p.results[id] = {
    stars: Math.max(prev.stars, Math.min(3, stars)),
    best_accuracy: Math.max(prev.best_accuracy, accuracy),
    completed_count: prev.completed_count + 1,
  };
  const total = totalStars(p);
  const newly: HatId[] = [];
  for (const hat of HATS) {
    if (total >= hat.requiredStars && !p.unlocked_hats.includes(hat.id)) {
      p.unlocked_hats.push(hat.id);
      newly.push(hat.id);
    }
  }
  writeLocal(p);
  return { progress: p, newly_unlocked_hats: newly, total_stars: total };
}

export async function updateSettings(settings: Settings): Promise<PlayerProgress> {
  if (isTauriRuntime()) return normalise(await invoke<PlayerProgress>('update_settings', { settings }));
  const p = readLocal();
  p.settings = { ...settings, equipped_hat: settings.equipped_hat && p.unlocked_hats.includes(settings.equipped_hat) ? settings.equipped_hat : null };
  writeLocal(p);
  return p;
}

export async function saveCustomSong(song: CustomSong): Promise<PlayerProgress> {
  if (isTauriRuntime()) return normalise(await invoke<PlayerProgress>('save_custom_song', { song }));
  const p = readLocal();
  p.custom_songs = [...p.custom_songs.filter((s) => s.id !== song.id), song];
  writeLocal(p);
  return p;
}

export async function deleteCustomSong(id: string): Promise<PlayerProgress> {
  if (isTauriRuntime()) return normalise(await invoke<PlayerProgress>('delete_custom_song', { id }));
  const p = readLocal();
  p.custom_songs = p.custom_songs.filter((s) => s.id !== id);
  delete p.results[id];
  writeLocal(p);
  return p;
}

/** Clears stars and hats but keeps settings and the user's own songs. */
export async function resetProgress(): Promise<PlayerProgress> {
  if (isTauriRuntime()) return normalise(await invoke<PlayerProgress>('reset_progress'));
  const p = readLocal();
  const fresh = { ...defaultProgress(), settings: p.settings, custom_songs: p.custom_songs };
  writeLocal(fresh);
  return fresh;
}
