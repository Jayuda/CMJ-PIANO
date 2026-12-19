import { describe, expect, it } from 'vitest';
import { parseScore } from '../music/score';
import { chordHeard, createSession, noteOn, summarize, tick } from './session';

const melody = parseScore({ notes: 'C4q D4q rq E4q' });

describe('wait mode', () => {
  it('waits for the right note and skips rests', () => {
    let s = createSession(melody, 'wait', true);
    let r = noteOn(s, 62, 'mic', []);
    expect(r.outcome).toBe('wrong');
    s = r.state;
    expect(s.cursor).toBe(0);
    s = noteOn(s, 60, 'mic', []).state;
    s = noteOn(s, 62, 'mic', []).state;
    expect(s.targets[s.cursor].pitches).toEqual([64]);
    r = noteOn(s, 64, 'mic', []);
    expect(r.outcome).toBe('good');
    expect(r.state.done).toBe(true);
    expect(r.state.marks).toEqual({ 0: 'good', 1: 'good', 3: 'good' });
    expect(summarize(r.state)).toMatchObject({ stars: 2, accuracy: 75, mistakes: 1, notes: 3 });
  });

  it('accepts another octave unless strict', () => {
    expect(noteOn(createSession(melody, 'wait', false), 72, 'mic', []).outcome).toBe('good');
    expect(noteOn(createSession(melody, 'wait', true), 72, 'mic', []).outcome).toBe('wrong');
  });

  it('chords: screen keys held together, or a complete chord from the microphone', () => {
    const chord = parseScore({ notes: '[C4E4G4]h [F4A4]h' });
    let s = createSession(chord, 'wait', true);
    let r = noteOn(s, 60, 'screen', []);
    expect(r.outcome).toBe('partial');
    r = noteOn(r.state, 64, 'screen', [60]);
    expect(r.outcome).toBe('partial');
    r = noteOn(r.state, 67, 'screen', [60, 64]);
    expect(r.outcome).toBe('good');
    s = r.state;
    // Single microphone notes never count as wrong during a chord: the chord check decides.
    expect(noteOn(s, 50, 'mic', []).outcome).toBe('ignored');
    expect(chordHeard(s, false).outcome).toBe('ignored');
    expect(chordHeard(s, true).state.done).toBe(true);
  });

  it('gives three stars for a clean play', () => {
    let s = createSession(melody, 'wait', true);
    for (const m of [60, 62, 64]) s = noteOn(s, m, 'keys', []).state;
    expect(summarize(s)).toMatchObject({ stars: 3, accuracy: 100, bestStreak: 3 });
  });
});

describe('tempo mode', () => {
  it('hits near the beat, misses late notes', () => {
    let s = createSession(melody, 'tempo', true);
    s = noteOn(s, 60, 'mic', [], 0.2).state; // C on time
    s = tick(s, 1.2);
    expect(s.marks[1]).toBeUndefined(); // D still within its window
    s = tick(s, 1.7);
    expect(s.marks[1]).toBe('miss');
    const late = noteOn(s, 64, 'mic', [], 3.1);
    expect(late.outcome).toBe('good');
    expect(late.state.done).toBe(true);
    expect(summarize(late.state).accuracy).toBe(67);
  });

  it('a note far from any beat is a mistake', () => {
    const s = createSession(melody, 'tempo', true);
    expect(noteOn(s, 60, 'mic', [], 2.0).outcome).toBe('wrong');
  });
});
