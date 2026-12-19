/**
 * Scores: a small text notation, its parser, and the layout used to draw it on a staff.
 *
 * Letter notation, tokens separated by spaces:
 *   C4q  F#4h.  Bb3e  rq  [C4E4G4]h  C4q:1 (finger 1)  |  (bar line, checked by tests)
 *   Durations: w h q e s, "." for dotted. A token without a duration repeats the previous one.
 *
 * Not angka (numbered notation used in Indonesian songbooks), relative to a "do" note:
 *   1 2 3 4 5 6 7 = do re mi fa sol la si, 0 = rest, 1' = high do, 5, = low sol,
 *   #4 / b7 = raised / lowered, "." or "-" holds the previous note one more beat,
 *   digits written together share one beat: 53 = two eighths, 5321 = four sixteenths.
 */

import { keyAlter, majorKeyFifths, makePitch, parsePitch, STEPS, type Clef, type Pitch } from './theory';

export type Base = 'w' | 'h' | 'q' | 'e' | 's';

export interface ScoreEvent {
  kind: 'note' | 'rest';
  pitches: Pitch[];
  /** Length in quarter-note beats. */
  beats: number;
  base: Base;
  dotted: boolean;
  /** Start, in beats from the beginning. */
  start: number;
  /** Continues into the next event (drawn with a tie; played as one note). */
  tie?: boolean;
  finger?: number;
  lyric?: string;
}

export interface Score {
  clef: Clef;
  /** Key signature: sharps positive, flats negative. */
  key: number;
  time: [number, number];
  /** Quarter notes per minute. */
  tempo: number;
  /** Beats before the first full bar. */
  pickup: number;
  events: ScoreEvent[];
  /** Beat positions of the bar lines written in the source, for checking. */
  writtenBars: number[];
}

export interface ScoreSource {
  notes?: string;
  angka?: string;
  /** For not angka: the note that "1" stands for, e.g. "C4". */
  doNote?: string;
  clef?: Clef;
  key?: number;
  time?: [number, number];
  tempo?: number;
  pickup?: number;
  /** Syllables for the notes in order; "_" skips a note; a trailing "-" joins to the next. */
  lyrics?: string;
}

const BASE_BEATS: Record<Base, number> = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
const SPLITS: [number, Base, boolean][] = [
  [4, 'w', false], [3, 'h', true], [2, 'h', false], [1.5, 'q', true],
  [1, 'q', false], [0.75, 'e', true], [0.5, 'e', false], [0.25, 's', false],
];

export function barBeats(time: [number, number]): number {
  return (time[0] * 4) / time[1];
}

export class ScoreError extends Error {}

export function parseScore(src: ScoreSource): Score {
  const { events, bars, key } = src.angka !== undefined ? parseAngka(src) : parseLetters(src.notes ?? '');
  const score: Score = {
    clef: src.clef ?? 'treble',
    key: src.key ?? key,
    time: src.time ?? [4, 4],
    tempo: src.tempo ?? 96,
    pickup: src.pickup ?? 0,
    events,
    writtenBars: bars,
  };
  if (src.lyrics) applyLyrics(score, src.lyrics);
  return score;
}

function durationOf(token: string): { base: Base; dotted: boolean } | null {
  const m = /([whqes])(\.?)$/.exec(token);
  return m ? { base: m[1] as Base, dotted: m[2] === '.' } : null;
}

function parseLetters(text: string): { events: ScoreEvent[]; bars: number[]; key: number } {
  const events: ScoreEvent[] = [];
  const bars: number[] = [];
  let start = 0;
  let last: { base: Base; dotted: boolean } = { base: 'q', dotted: false };
  for (const raw of text.trim().split(/\s+/).filter(Boolean)) {
    if (raw === '|') {
      bars.push(start);
      continue;
    }
    const [body, fingerText] = raw.split(':');
    const m = /^(\[(?:[A-G][#b]?\d)+\]|[A-G][#b]?\d|r)([whqes]\.?)?(~)?$/.exec(body);
    if (!m) throw new ScoreError(`Cannot read "${raw}"`);
    const dur = m[2] ? durationOf(m[2])! : last;
    last = dur;
    const beats = BASE_BEATS[dur.base] * (dur.dotted ? 1.5 : 1);
    const pitches =
      m[1] === 'r'
        ? []
        : (m[1].startsWith('[') ? m[1].slice(1, -1).match(/[A-G][#b]?\d/g)! : [m[1]]).map((t) => parsePitch(t)!);
    events.push({
      kind: pitches.length ? 'note' : 'rest',
      pitches,
      beats,
      base: dur.base,
      dotted: dur.dotted,
      start,
      tie: m[3] === '~' || undefined,
      finger: fingerText ? Number(fingerText) : undefined,
    });
    start += beats;
  }
  return { events, bars, key: 0 };
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

function parseAngka(src: ScoreSource): { events: ScoreEvent[]; bars: number[]; key: number } {
  const tonic = parsePitch(src.doNote ?? 'C4');
  if (!tonic) throw new ScoreError(`Unknown do note "${src.doNote}"`);
  const key = src.key ?? majorKeyFifths(tonic) ?? 0;
  const tonicIndex = STEPS.indexOf(tonic.step);

  const toPitch = (degree: number, accidental: number, shift: number): Pitch => {
    const steps = tonicIndex + degree - 1;
    const step = STEPS[steps % 7];
    const octave = tonic.octave + Math.floor(steps / 7) + shift;
    // The note of the major scale, then the written raise/lower.
    const target = tonic.midi + MAJOR[degree - 1] + 12 * shift + accidental;
    const natural = makePitch(step, 0, octave);
    const alter = target - natural.midi;
    return makePitch(step, alter, octave);
  };

  // First collect (pitch | rest, beats); dots extend the previous one.
  const raw: { pitch: Pitch | null; beats: number }[] = [];
  const bars: number[] = [];
  let total = 0;
  for (const token of (src.angka ?? '').trim().split(/\s+/).filter(Boolean)) {
    if (token === '|') {
      bars.push(total);
      continue;
    }
    if (token === '.' || token === '-') {
      if (!raw.length) throw new ScoreError('A song cannot start with "."');
      raw[raw.length - 1].beats += 1;
      total += 1;
      continue;
    }
    const notes = token.match(/[#b]?[0-7][',]*/g);
    if (!notes || notes.join('') !== token) throw new ScoreError(`Cannot read "${token}"`);
    for (const n of notes) {
      const m = /^([#b]?)([0-7])([',]*)$/.exec(n)!;
      const degree = Number(m[2]);
      const shift = (m[3].match(/'/g)?.length ?? 0) - (m[3].match(/,/g)?.length ?? 0);
      const accidental = m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0;
      raw.push({ pitch: degree === 0 ? null : toPitch(degree, accidental, shift), beats: 1 / notes.length });
    }
    total += 1;
  }

  // Then write each length as notes a staff can show, tied together when needed.
  const events: ScoreEvent[] = [];
  let start = 0;
  for (const { pitch, beats } of raw) {
    let left = beats;
    while (left > 0.001) {
      const [b, base, dotted] = SPLITS.find(([v]) => v <= left + 0.001) ?? SPLITS[SPLITS.length - 1];
      left -= b;
      events.push({
        kind: pitch ? 'note' : 'rest',
        pitches: pitch ? [pitch] : [],
        beats: b,
        base,
        dotted,
        start,
        tie: pitch && left > 0.001 ? true : undefined,
      });
      start += b;
    }
  }
  return { events, bars, key };
}

function applyLyrics(score: Score, lyrics: string) {
  const words = lyrics.trim().split(/\s+/);
  let w = 0;
  for (let i = 0; i < score.events.length && w < words.length; i++) {
    const e = score.events[i];
    if (e.kind !== 'note' || (i > 0 && score.events[i - 1].tie)) continue;
    const word = words[w++];
    if (word !== '_') e.lyric = word;
  }
}

/** A note (or chord) the player has to play. Tied continuations are part of the same target. */
export interface Target {
  /** Index of the event in `score.events`. */
  event: number;
  pitches: number[];
  start: number;
  beats: number;
}

export function targetsOf(score: Score): Target[] {
  const out: Target[] = [];
  score.events.forEach((e, i) => {
    if (e.kind !== 'note') return;
    const prev = score.events[i - 1];
    if (prev?.tie && out.length) {
      out[out.length - 1].beats += e.beats;
      return;
    }
    out.push({ event: i, pitches: e.pitches.map((p) => p.midi), start: e.start, beats: e.beats });
  });
  return out;
}

export function totalBeats(score: Score): number {
  const last = score.events[score.events.length - 1];
  return last ? last.start + last.beats : 0;
}

/** Beat positions where bar lines fall, from the time signature and pickup. */
export function barLines(score: Score): number[] {
  const bar = barBeats(score.time);
  const end = totalBeats(score);
  const out: number[] = [];
  for (let b = score.pickup > 0 ? score.pickup : bar; b < end - 0.001; b += bar) out.push(b);
  return out;
}

/** Highest and lowest notes, for fitting the on-screen piano. */
export function range(score: Score): [number, number] {
  const all = score.events.flatMap((e) => e.pitches.map((p) => p.midi));
  return all.length ? [Math.min(...all), Math.max(...all)] : [60, 72];
}

// ---------------------------------------------------------------- layout

export interface LaidEvent {
  index: number;
  x: number;
  event: ScoreEvent;
  /** Accidental to draw for each pitch (null when the key signature or bar already says so). */
  accidentals: (number | null)[];
}

export interface Layout {
  events: LaidEvent[];
  bars: number[];
  width: number;
}

/** Horizontal room for a note, in staff spaces: longer notes get more, but not proportionally. */
export function advance(beats: number): number {
  return 3.4 + 2.6 * Math.log2(1 + beats * 2);
}

export function layoutScore(score: Score, startX: number): Layout {
  const bars = barLines(score);
  const events: LaidEvent[] = [];
  const barXs: number[] = [];
  let x = startX;
  let bar = 0;
  let carried = new Map<string, number>();
  score.events.forEach((event, index) => {
    while (bar < bars.length && event.start >= bars[bar] - 0.001) {
      barXs.push(x - 1.2);
      x += 1.2;
      bar++;
      carried = new Map();
    }
    const accidentals = event.pitches.map((p) => {
      const id = `${p.step}${p.octave}`;
      const inForce = carried.get(id) ?? keyAlter(score.key, p.step);
      if (inForce === p.alter) return null;
      carried.set(id, p.alter);
      return p.alter;
    });
    if (accidentals.some((a) => a !== null)) x += 1.3;
    events.push({ index, x, event, accidentals });
    x += advance(event.beats) + (event.lyric && event.lyric.length > 4 ? (event.lyric.length - 4) * 0.55 : 0);
  });
  return { events, bars: barXs, width: x + 1 };
}
