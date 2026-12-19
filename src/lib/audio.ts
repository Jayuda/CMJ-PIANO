/**
 * Offline sounds with Web Audio. Anything with a pitch would be heard by the microphone as a
 * note, so play-time feedback is made of filtered noise, and pitched sounds (demo notes, the
 * fanfare, the voice) mute the microphone while they sound.
 */
import { muteMicFor } from './input/noteInput.svelte';
import type { Language } from './types';

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (noise) return noise;
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

function burst(seconds: number, filter: BiquadFilterType, hz: number, gain: number, sweepTo?: number, delay = 0) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const f = c.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(hz, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + seconds);
  f.Q.value = 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t, Math.random() * 0.5);
  src.stop(t + seconds + 0.02);
}

/** Bright "shh-ik" for a right note. Not pitched, so the microphone ignores it. */
export function playGood(enabled: boolean) {
  if (enabled) burst(0.12, 'highpass', 5000, 0.12, 9000);
}

/** Soft low thump for a wrong note. */
export function playOops(enabled: boolean) {
  if (enabled) burst(0.14, 'lowpass', 600, 0.16, 250);
}

/** Metronome tick (accented on the first beat of a bar). */
export function playClick(accent: boolean, enabled: boolean, delay = 0) {
  if (enabled) burst(0.04, 'bandpass', accent ? 3800 : 2600, accent ? 0.35 : 0.22, undefined, delay);
}

/** A simple piano-like note. Mutes the microphone while it rings. */
export function playPiano(midi: number, seconds: number, enabled: boolean, delay = 0) {
  if (!enabled) return;
  const c = audio();
  if (!c) return;
  const t = c.currentTime + delay;
  const hz = 440 * 2 ** ((midi - 69) / 12);
  const out = c.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(0.32, t + 0.008);
  out.gain.exponentialRampToValueAtTime(0.12, t + 0.25);
  out.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.3, seconds) + 0.25);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(9000, hz * 8), t);
  lp.frequency.exponentialRampToValueAtTime(Math.min(4000, hz * 3), t + 0.4);
  out.connect(lp).connect(c.destination);
  [
    [1, 'triangle', 1],
    [2, 'sine', 0.35],
    [3, 'sine', 0.12],
  ].forEach(([mult, type, amp]) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type as OscillatorType;
    o.frequency.value = hz * (mult as number);
    g.gain.value = amp as number;
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + seconds + 0.3);
  });
  muteMicFor((delay + seconds) * 1000 + 450);
}

export function playFanfare(enabled: boolean) {
  if (!enabled) return;
  [72, 76, 79, 84].forEach((m, i) => playPiano(m, i === 3 ? 0.7 : 0.2, true, i * 0.12));
}

export function speakText(text: string, lang: Language, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'id' ? 'id-ID' : 'en-US';
    u.rate = 0.92;
    u.pitch = 1.15;
    // A voice has a pitch too: keep the microphone deaf while it talks.
    muteMicFor(1200 + text.length * 75);
    window.speechSynthesis.speak(u);
  } catch {
    // speech is optional
  }
}

export function stopSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
