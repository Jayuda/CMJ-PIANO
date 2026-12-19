/**
 * Shared by every game scene (adapted from Jungle Ketik's story scenes).
 * Scenes only draw from SceneState; the game screen turns right notes into distance.
 */
import type { HatId, MascotId, MascotMood } from './types';

export interface WordToken {
  /** Index of the current note, the number of notes, its name, and 0 (kept for the river scene). */
  unit: number;
  units: number;
  text: string;
  typed: number;
}

export interface Motion {
  value: number;
  velocity: number;
}

/** Everything a scene needs to draw one frame. Scenes never read the notes themselves. */
export interface SceneState extends WordToken {
  distance: number;
  worldLength: number;
  ratio: number;
  /** 0 = standing still, 1 = full speed. */
  speed: number;
  /** Seconds since the story opened. */
  time: number;
  chapter: number;
  marks: number[];
  /** Name of every note in order; `unit` points at the current one. */
  tokens: string[];
  oops: boolean;
  /** Echo games: the parrot is singing (listen) or waiting for the child (play). */
  phase?: 'listen' | 'play';
}

export interface SceneProps {
  s: SceneState;
  mascot: MascotId;
  hat: HatId | null;
  mood: MascotMood;
}

/** Critically damped follow: eases in, glides, and comes to a complete stop at the target. */
export function smoothDamp(m: Motion, target: number, smoothTime: number, dt: number): Motion {
  const omega = 2 / smoothTime;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = m.value - target;
  const temp = (m.velocity + omega * change) * dt;
  const value = target + (change + temp) * exp;
  if (value >= target || target - value < 0.2) return { value: target, velocity: 0 };
  return { value, velocity: (m.velocity - omega * temp) * exp };
}

export function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

/** Position of a repeating background item that scrolls by `shift` inside a looping `span`. */
export function wrap(base: number, shift: number, span: number, margin = 150): number {
  return ((((base - shift) % span) + span) % span) - margin;
}

/** Progress (0-1) inside one chapter. */
export function chapterProgress(s: SceneState, chapter: number): number {
  const start = chapter === 0 ? 0 : s.marks[chapter - 1];
  const p = clamp01((s.ratio - start) / (s.marks[chapter] - start));
  return p > 0.985 ? 1 : p; // do not wait for the last pixels of the glide
}

/** Drawing index (see Fruit.svelte) for each fruit name a child can type. */
const FRUIT_KINDS: Record<string, number> = {
  apple: 0, apel: 0,
  orange: 1, jeruk: 1,
  melon: 2, semangka: 2,
  grape: 3, anggur: 3,
  pear: 4, pir: 4,
  banana: 5, pisang: 5,
  mango: 6, mangga: 6,
  kiwi: 7,
  plum: 8, manggis: 8,
};

/** The fruit a word names, or any fruit (by position) when the word is not a fruit. */
export function fruitKind(word: string | undefined, position: number): number {
  return FRUIT_KINDS[word ?? ''] ?? position % 9;
}

export function isFruitName(word: string): boolean {
  return word in FRUIT_KINDS;
}

/** Blend through a list of [r,g,b] stops. */
export function mixStops(stops: [number, number, number][], t: number): string {
  const pos = clamp01(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(pos));
  const f = pos - i;
  const c = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f));
  return `rgb(${c.join(',')})`;
}

/** A frozen frame, used for the story picker's preview pictures. */
export function previewState(ratio = 0.42): SceneState {
  const worldLength = 4800;
  return {
    distance: ratio * worldLength,
    worldLength,
    ratio,
    speed: 0.8,
    time: 2.1,
    chapter: 1,
    marks: [1 / 3, 2 / 3, 1],
    tokens: [],
    oops: false,
    unit: 3,
    units: 9,
    text: '',
    typed: 0,
  };
}
