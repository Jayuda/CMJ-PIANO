/** Note spelling, names and staff positions. */

export type Step = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type Clef = 'treble' | 'bass';
export type NoteNames = 'letters' | 'solfege';

export interface Pitch {
  step: Step;
  /** -1 flat, 0 natural, 1 sharp. */
  alter: number;
  octave: number;
  midi: number;
}

export const STEPS: Step[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const STEP_SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const SOLFEGE = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];

export function makePitch(step: Step, alter: number, octave: number): Pitch {
  const midi = 12 * (octave + 1) + STEP_SEMITONES[STEPS.indexOf(step)] + alter;
  return { step, alter, octave, midi };
}

/** "C4", "F#4", "Bb3" */
export function parsePitch(text: string): Pitch | null {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(text);
  if (!m) return null;
  return makePitch(m[1] as Step, m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, Number(m[3]));
}

export function pitchText(p: Pitch): string {
  return `${p.step}${p.alter > 0 ? '#' : p.alter < 0 ? 'b' : ''}${p.octave}`;
}

/** Sharps (positive) or flats (negative) in a key signature, in the order they are written. */
const SHARP_ORDER: Step[] = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER: Step[] = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

export function keyAlter(fifths: number, step: Step): number {
  if (fifths > 0) return SHARP_ORDER.slice(0, fifths).includes(step) ? 1 : 0;
  if (fifths < 0) return FLAT_ORDER.slice(0, -fifths).includes(step) ? -1 : 0;
  return 0;
}

export function keySignatureSteps(fifths: number): Step[] {
  return fifths >= 0 ? SHARP_ORDER.slice(0, fifths) : FLAT_ORDER.slice(0, -fifths);
}

/** Spells a MIDI note the way the key prefers (sharps in sharp keys, flats in flat keys). */
export function spellMidi(midi: number, fifths = 0): Pitch {
  const octave = Math.floor(midi / 12) - 1;
  const pc = ((midi % 12) + 12) % 12;
  // Prefer the key's own notes first (Cb and B# sit in the neighbouring octave).
  for (const step of STEPS) {
    for (const oct of [octave, octave - 1, octave + 1]) {
      const p = makePitch(step, keyAlter(fifths, step), oct);
      if (p.midi === midi) return p;
    }
  }
  const naturalIndex = STEP_SEMITONES.indexOf(pc);
  if (naturalIndex >= 0) return makePitch(STEPS[naturalIndex], 0, octave);
  if (fifths < 0) return makePitch(STEPS[STEP_SEMITONES.indexOf(pc + 1)], -1, octave);
  return makePitch(STEPS[STEP_SEMITONES.indexOf(pc - 1)], 1, octave);
}

/** Diatonic steps above C0: C4 = 28. */
export function diatonic(p: Pitch): number {
  return p.octave * 7 + STEPS.indexOf(p.step);
}

/** Half-spaces above the bottom staff line (0 = bottom line, 8 = top line). */
export function staffPosition(p: Pitch, clef: Clef): number {
  return diatonic(p) - (clef === 'treble' ? 30 /* E4 */ : 18 /* G2 */);
}

export function noteName(p: Pitch, names: NoteNames): string {
  const base = names === 'solfege' ? SOLFEGE[STEPS.indexOf(p.step)] : p.step;
  return base + (p.alter > 0 ? '#' : p.alter < 0 ? 'b' : '');
}

const CHORD_SHAPES: [number[], string][] = [
  [[0, 4, 7], ''],
  [[0, 3, 7], 'm'],
  [[0, 4, 7, 10], '7'],
  [[0, 3, 6], 'dim'],
];

/** Root and suffix of a triad or seventh chord in any inversion ("C", "Am", "G7"), or null. */
export function chordOf(pitches: Pitch[]): { root: Pitch; suffix: string } | null {
  if (pitches.length < 3) return null;
  const pcs = [...new Set(pitches.map((p) => ((p.midi % 12) + 12) % 12))];
  for (const root of pitches) {
    const r = ((root.midi % 12) + 12) % 12;
    const rel = pcs.map((pc) => (pc - r + 12) % 12).sort((a, b) => a - b);
    for (const [shape, suffix] of CHORD_SHAPES) {
      if (shape.length === rel.length && shape.every((v, i) => v === rel[i])) return { root, suffix };
    }
  }
  return null;
}

/** Label under a note or chord: the chord name when it is one, else the lowest note. */
export function eventLabel(pitches: Pitch[], names: NoteNames): { text: string; step: Step } {
  const chord = chordOf(pitches);
  const p = chord?.root ?? pitches[0];
  return { text: noteName(p, names) + (chord?.suffix ?? ''), step: p.step };
}

export function midiName(midi: number, names: NoteNames, fifths = 0): string {
  return noteName(spellMidi(midi, fifths), names);
}

export function isBlackKey(midi: number): boolean {
  return [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);
}

/** Do two notes match? Without `strictOctave`, the same note in any octave counts. */
export function sameNote(a: number, b: number, strictOctave: boolean): boolean {
  return strictOctave ? a === b : (((a - b) % 12) + 12) % 12 === 0;
}

/** Key signature (in fifths) of a major key whose tonic is `p`, or null for unusual keys. */
export function majorKeyFifths(p: Pitch): number | null {
  const name = `${p.step}${p.alter > 0 ? '#' : p.alter < 0 ? 'b' : ''}`;
  const table: Record<string, number> = {
    C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6,
    F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6,
  };
  return name in table ? table[name] : null;
}

/** A pleasant colour for each note letter, shared by the staff labels and piano keys. */
export const NOTE_COLORS: Record<Step, string> = {
  C: '#EF476F',
  D: '#F78C35',
  E: '#F2C230',
  F: '#3FB56B',
  G: '#2BB3C9',
  A: '#4D7CFE',
  B: '#A066E0',
};
