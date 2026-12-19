/**
 * The play engine, shared by lessons, songs and games. Pure functions over plain state.
 *
 * wait  mode: the score waits for the right note (or chord) before moving on.
 * tempo mode: a beat clock runs; each note must be played near its time or it is missed.
 */
import { sameNote } from '../music/theory';
import { targetsOf, type Score, type Target } from '../music/score';
import type { NoteSource } from '../input/noteInput.svelte';
import type { PlayMode, Summary } from '../types';

export type Mark = 'good' | 'miss';

export interface SessionState {
  mode: PlayMode;
  strictOctave: boolean;
  targets: Target[];
  /** Index into `targets` of the note to play now. */
  cursor: number;
  /** By score event index. */
  marks: Record<number, Mark>;
  good: number;
  mistakes: number;
  streak: number;
  bestStreak: number;
  done: boolean;
}

export type Outcome = 'good' | 'wrong' | 'partial' | 'ignored';

/** How far from its beat a note may be played in tempo mode. */
export const TEMPO_WINDOW = 0.55;

export function createSession(score: Score, mode: PlayMode, strictOctave: boolean): SessionState {
  const targets = targetsOf(score);
  return {
    mode,
    strictOctave,
    targets,
    cursor: 0,
    marks: {},
    good: 0,
    mistakes: 0,
    streak: 0,
    bestStreak: 0,
    done: targets.length === 0,
  };
}

export function currentTarget(s: SessionState): Target | null {
  return s.done ? null : (s.targets[s.cursor] ?? null);
}

function hits(t: Target, midi: number, strict: boolean): boolean {
  return t.pitches.some((p) => sameNote(p, midi, strict));
}

function covers(t: Target, notes: number[], strict: boolean): boolean {
  return t.pitches.every((p) => notes.some((n) => sameNote(n, p, strict)));
}

function resolve(s: SessionState, index: number, mark: Mark): SessionState {
  const t = s.targets[index];
  const marks = { ...s.marks, [t.event]: mark };
  const good = s.good + (mark === 'good' ? 1 : 0);
  const streak = mark === 'good' ? s.streak + 1 : 0;
  let cursor = s.cursor;
  while (cursor < s.targets.length && marks[s.targets[cursor].event]) cursor++;
  return {
    ...s,
    marks,
    good,
    streak,
    bestStreak: Math.max(s.bestStreak, streak),
    cursor,
    done: cursor >= s.targets.length,
  };
}

function wrong(s: SessionState): SessionState {
  return { ...s, mistakes: s.mistakes + 1, streak: 0 };
}

/**
 * A key went down. `held` is every key held on screen/keyboard (for chords),
 * `beat` the tempo clock (tempo mode only).
 */
export function noteOn(
  s: SessionState,
  midi: number,
  source: NoteSource,
  held: number[],
  beat = 0
): { state: SessionState; outcome: Outcome } {
  if (s.done) return { state: s, outcome: 'ignored' };
  const strict = s.strictOctave;

  let index = s.cursor;
  if (s.mode === 'tempo') {
    // The nearest unplayed note around this beat.
    const near = s.targets
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => !s.marks[t.event] && Math.abs(t.start - beat) <= TEMPO_WINDOW);
    const match = near.find(({ t }) => hits(t, midi, strict));
    if (!near.length) return { state: wrong(s), outcome: 'wrong' };
    index = (match ?? near[0]).i;
  }
  const t = s.targets[index];

  if (t.pitches.length > 1) {
    // Chords: the microphone answers with a chord event; single mic notes are only hints.
    if (source === 'mic') return { state: s, outcome: hits(t, midi, strict) ? 'partial' : 'ignored' };
    if (covers(t, [...held, midi], strict)) return { state: resolve(s, index, 'good'), outcome: 'good' };
    return hits(t, midi, strict) ? { state: s, outcome: 'partial' } : { state: wrong(s), outcome: 'wrong' };
  }

  if (hits(t, midi, strict)) return { state: resolve(s, index, 'good'), outcome: 'good' };
  return { state: wrong(s), outcome: 'wrong' };
}

/** The microphone heard the expected chord notes together. */
export function chordHeard(s: SessionState, complete: boolean): { state: SessionState; outcome: Outcome } {
  const t = currentTarget(s);
  if (!t || t.pitches.length < 2 || !complete) return { state: s, outcome: 'ignored' };
  return { state: resolve(s, s.cursor, 'good'), outcome: 'good' };
}

/** Tempo mode: mark notes whose time has passed as missed. */
export function tick(s: SessionState, beat: number): SessionState {
  if (s.mode !== 'tempo' || s.done) return s;
  let next = s;
  while (!next.done) {
    const t = next.targets[next.cursor];
    if (t.start + TEMPO_WINDOW >= beat) break;
    next = resolve(next, next.cursor, 'miss');
  }
  return next;
}

export function summarize(s: SessionState): Summary {
  const notes = s.targets.length;
  const accuracy =
    s.mode === 'wait'
      ? (100 * s.good) / Math.max(1, s.good + s.mistakes)
      : (100 * s.good) / Math.max(1, notes + s.mistakes * 0.5);
  const rounded = Math.round(accuracy);
  return {
    stars: rounded >= 90 ? 3 : rounded >= 70 ? 2 : 1,
    accuracy: rounded,
    notes,
    mistakes: s.mistakes,
    bestStreak: s.bestStreak,
  };
}
