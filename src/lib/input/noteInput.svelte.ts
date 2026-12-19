/**
 * One stream of note events from every source: the microphone (through Rust), the on-screen
 * piano, and the computer keyboard. Screens subscribe once and never care where a note came from.
 */
import { Channel, invoke } from '@tauri-apps/api/core';
import { isTauriRuntime } from '../storage';

export type NoteSource = 'mic' | 'screen' | 'keys';

export type NoteEvent =
  | { type: 'on'; midi: number; source: NoteSource }
  | { type: 'off'; midi: number; source: NoteSource }
  /** Microphone only: which of the expected notes sound together. */
  | { type: 'chord'; notes: number[]; complete: boolean; source: 'mic' };

type MicEvent =
  | { kind: 'started'; device: string; sampleRate: number }
  | { kind: 'level'; rms: number; midi: number | null; cents: number }
  | { kind: 'noteOn'; midi: number; cents: number }
  | { kind: 'noteOff'; midi: number }
  | { kind: 'chord'; notes: number[]; complete: boolean }
  | { kind: 'error'; message: string };

export type MicStatus = 'off' | 'starting' | 'on' | 'error' | 'unavailable';

/** Live microphone state for meters and the settings screen. */
export const mic = $state({
  status: 'off' as MicStatus,
  device: '',
  error: '',
  level: 0,
  /** Note the microphone hears right now (for the tuner and the piano). */
  midi: null as number | null,
  cents: 0,
});

/** Keys currently held on screen or keyboard. */
export const held = $state({ notes: [] as number[] });

type Listener = (e: NoteEvent) => void;
const listeners = new Set<Listener>();
let mutedUntil = 0;

export function onNote(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(e: NoteEvent) {
  for (const fn of listeners) fn(e);
}

/** Ignore the microphone while the app itself plays notes (and a moment after, for the echo). */
export function muteMicFor(ms: number) {
  mutedUntil = Math.max(mutedUntil, performance.now() + ms);
}

export function micMuted(): boolean {
  return performance.now() < mutedUntil;
}

// ------------------------------------------------------------------ microphone

let lastExpected = '';

export async function startMic(device: string | null, sensitivity: number): Promise<void> {
  if (!isTauriRuntime()) {
    mic.status = 'unavailable';
    mic.error = 'The microphone works in the installed app.';
    return;
  }
  mic.status = 'starting';
  mic.error = '';
  const channel = new Channel<MicEvent>();
  channel.onmessage = (m) => {
    switch (m.kind) {
      case 'started':
        mic.status = 'on';
        mic.device = m.device;
        break;
      case 'level':
        mic.level = m.rms;
        mic.midi = micMuted() ? null : m.midi;
        mic.cents = m.cents;
        break;
      case 'noteOn':
        if (!micMuted()) emit({ type: 'on', midi: m.midi, source: 'mic' });
        break;
      case 'noteOff':
        emit({ type: 'off', midi: m.midi, source: 'mic' });
        break;
      case 'chord':
        if (!micMuted()) emit({ type: 'chord', notes: m.notes, complete: m.complete, source: 'mic' });
        break;
      case 'error':
        mic.status = 'error';
        mic.error = m.message;
        break;
    }
  };
  try {
    lastExpected = '';
    await invoke('start_listening', { onEvent: channel, device, sensitivity });
  } catch (e) {
    mic.status = 'error';
    mic.error = String(e);
  }
}

export async function stopMic(): Promise<void> {
  if (!isTauriRuntime()) return;
  mic.status = 'off';
  mic.level = 0;
  mic.midi = null;
  await invoke('stop_listening').catch(() => {});
}

/** Tell the microphone which notes we wait for; two or more switch on the chord check. */
export function setExpected(notes: number[]) {
  const key = notes.join(',');
  if (key === lastExpected || !isTauriRuntime() || mic.status !== 'on') return;
  lastExpected = key;
  invoke('set_expected', { notes }).catch(() => {});
}

export function setSensitivity(sensitivity: number) {
  if (isTauriRuntime()) invoke('set_sensitivity', { sensitivity }).catch(() => {});
}

export async function listInputs(): Promise<string[]> {
  if (!isTauriRuntime()) return [];
  return invoke<string[]>('list_inputs').catch(() => []);
}

// ------------------------------------------------------------------ screen and keyboard

export function press(midi: number, source: NoteSource = 'screen') {
  if (held.notes.includes(midi)) return;
  held.notes = [...held.notes, midi];
  emit({ type: 'on', midi, source });
}

export function release(midi: number, source: NoteSource = 'screen') {
  if (!held.notes.includes(midi)) return;
  held.notes = held.notes.filter((n) => n !== midi);
  emit({ type: 'off', midi, source });
}

/** Computer keys laid out like a piano: A W S E D F T G Y H U J K O L P ; */
const KEY_MAP: Record<string, number> = {
  a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11,
  k: 12, o: 13, l: 14, p: 15, ';': 16,
};

export const keyboard = $state({ octave: 4 });

function keyMidi(e: KeyboardEvent): number | null {
  const offset = KEY_MAP[e.key.toLowerCase()];
  return offset === undefined ? null : 12 * (keyboard.octave + 1) + offset;
}

function onKeyDown(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if ((e.target as HTMLElement | null)?.closest('input, textarea, select')) return;
  if (e.key === 'z') keyboard.octave = Math.max(2, keyboard.octave - 1);
  else if (e.key === 'x') keyboard.octave = Math.min(6, keyboard.octave + 1);
  const midi = keyMidi(e);
  if (midi !== null) press(midi, 'keys');
}

function onKeyUp(e: KeyboardEvent) {
  const midi = keyMidi(e);
  if (midi !== null) release(midi, 'keys');
}

let keyboardBound = false;

export function bindComputerKeyboard() {
  if (keyboardBound || typeof window === 'undefined') return;
  keyboardBound = true;
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => held.notes.forEach((n) => release(n, 'keys')));
}
