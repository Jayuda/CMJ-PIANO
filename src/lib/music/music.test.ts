import { describe, expect, it } from 'vitest';
import { LESSONS, randomNotes, UNITS } from './curriculum';
import { ANGKA_EXAMPLE, SONGS } from './songs';
import { GAMES, gamePieces, gameScore } from '../games/games';
import { barBeats, barLines, layoutScore, parseScore, targetsOf, totalBeats, type ScoreSource } from './score';
import { eventLabel, midiName, parsePitch, sameNote, spellMidi, staffPosition } from './theory';
import { GLYPHS } from './glyphs';

describe('theory', () => {
  it('reads pitches and staff positions', () => {
    expect(parsePitch('C4')?.midi).toBe(60);
    expect(parsePitch('F#4')?.midi).toBe(66);
    expect(parsePitch('Bb3')?.midi).toBe(58);
    expect(staffPosition(parsePitch('E4')!, 'treble')).toBe(0);
    expect(staffPosition(parsePitch('F5')!, 'treble')).toBe(8);
    expect(staffPosition(parsePitch('C4')!, 'treble')).toBe(-2);
    expect(staffPosition(parsePitch('G2')!, 'bass')).toBe(0);
    expect(staffPosition(parsePitch('A3')!, 'bass')).toBe(8);
  });

  it('spells notes for the key', () => {
    expect(midiName(66, 'letters', 1)).toBe('F#');
    expect(midiName(70, 'letters', -1)).toBe('Bb');
    expect(midiName(61, 'letters', 0)).toBe('C#');
    expect(midiName(60, 'solfege')).toBe('Do');
    expect(spellMidi(71, -6).step).toBe('C'); // C flat in G flat major
  });

  it('compares notes with and without octave', () => {
    expect(sameNote(60, 72, false)).toBe(true);
    expect(sameNote(60, 72, true)).toBe(false);
    expect(sameNote(60, 61, false)).toBe(false);
  });
});

describe('chord labels', () => {
  const pp = (...n: string[]) => n.map((s) => parsePitch(s)!);
  it('names triads in any inversion', () => {
    expect(eventLabel(pp('C4', 'E4', 'G4'), 'letters').text).toBe('C');
    expect(eventLabel(pp('B3', 'D4', 'G4'), 'letters').text).toBe('G');
    expect(eventLabel(pp('C4', 'F4', 'A4'), 'letters').text).toBe('F');
    expect(eventLabel(pp('A3', 'C4', 'E4'), 'solfege').text).toBe('Lam');
    expect(eventLabel(pp('G3', 'B3', 'D4', 'F4'), 'letters').text).toBe('G7');
  });
  it('falls back to the lowest note', () => {
    expect(eventLabel(pp('C4', 'G4'), 'letters').text).toBe('C');
    expect(eventLabel(pp('E4'), 'letters').text).toBe('E');
  });
});

describe('score parser', () => {
  it('reads letters, rests, chords, dots, fingers and carries the last duration', () => {
    const s = parseScore({ notes: 'C4q:1 D4 rh | [C4E4G4]h. G4e A4' });
    expect(s.events.map((e) => [e.kind, e.beats])).toEqual([
      ['note', 1], ['note', 1], ['rest', 2], ['note', 3], ['note', 0.5], ['note', 0.5],
    ]);
    expect(s.events[0].finger).toBe(1);
    expect(s.events[3].pitches.map((p) => p.midi)).toEqual([60, 64, 67]);
    expect(s.writtenBars).toEqual([4]);
  });

  it('reads not angka relative to do, with octaves, holds, shared beats and accidentals', () => {
    const s = parseScore({ angka: "1 5, . 1' | 53 #4 0", doNote: 'C4' });
    expect(s.events.map((e) => [e.pitches[0]?.midi ?? null, e.beats])).toEqual([
      [60, 1], [55, 2], [72, 1], [67, 0.5], [64, 0.5], [66, 1], [null, 1],
    ]);
    const g = parseScore({ angka: '7 1', doNote: 'G4' });
    expect(g.key).toBe(1);
    expect(g.events[0].pitches[0].midi).toBe(78); // si above G4 is F sharp 5
    expect(g.events[0].pitches[0].alter).toBe(1);
  });

  it('ties long not angka notes and plays them as one target', () => {
    const s = parseScore({ angka: '1 . . . . 2', doNote: 'C4' }); // five beats, then one
    expect(s.events.map((e) => e.beats)).toEqual([4, 1, 1]);
    expect(s.events[0].tie).toBe(true);
    expect(targetsOf(s).map((t) => [t.pitches[0], t.beats])).toEqual([[60, 5], [62, 1]]);
  });

  it('puts lyrics on notes, skipping rests and tied continuations', () => {
    const s = parseScore({ notes: 'C4h~ C4q rq D4q', lyrics: 'la li' });
    expect(s.events.map((e) => e.lyric)).toEqual(['la', undefined, undefined, 'li']);
  });

  it('rejects nonsense', () => {
    expect(() => parseScore({ notes: 'H4q' })).toThrow();
    expect(() => parseScore({ angka: '8 9' })).toThrow();
    expect(() => parseScore({ angka: '. 1' })).toThrow();
  });

  it('lays out accidentals once per bar and not for the key signature', () => {
    const s = parseScore({ key: 1, notes: 'F#4q F4q F4q F#4q | F4q' });
    const acc = layoutScore(s, 0).events.map((e) => e.accidentals[0]);
    expect(acc).toEqual([null, 0, null, 1, 0]);
  });
});

/** Every piece of music in the app must parse, fit its bars, and stay within a playable range. */
function checkPiece(name: string, src: ScoreSource) {
  const s = parseScore(src);
  const lines = barLines(s);
  for (const b of s.writtenBars) {
    if (Math.abs(b - totalBeats(s)) < 0.001) continue; // final bar line
    expect(lines.some((l) => Math.abs(l - b) < 0.001), `${name}: bar line at beat ${b} is off (bars ${barBeats(s.time)})`).toBe(true);
  }
  expect(s.writtenBars.length, `${name}: missing bar lines`).toBeGreaterThanOrEqual(lines.length);
  const midis = s.events.flatMap((e) => e.pitches.map((p) => p.midi));
  expect(midis.length, `${name}: no notes`).toBeGreaterThan(0);
  for (const m of midis) expect(m >= 36 && m <= 84, `${name}: note ${m} out of range`).toBe(true);
  if (src.lyrics) {
    const syllables = src.lyrics.trim().split(/\s+/).length;
    expect(syllables, `${name}: lyrics do not match notes`).toBe(targetsOf(s).length);
  }
}

describe('content', () => {
  it('has eight units and unique ids', () => {
    expect(UNITS).toHaveLength(8);
    const ids = [...LESSONS.map((l) => l.id), ...SONGS.map((s) => s.id), ...GAMES.map((g) => g.id)];
    expect(new Set(ids).size).toBe(ids.length);
    expect(GAMES).toHaveLength(10);
  });

  it('every lesson is valid music', () => {
    for (const l of LESSONS) {
      const src = l.random ? { ...l.score, notes: randomNotes(l.random.pool, l.random.count, 7) } : l.score;
      checkPiece(l.id, src);
    }
  });

  it('every song is valid music', () => {
    for (const s of SONGS) checkPiece(s.id, s.score);
    checkPiece('angka example', { angka: ANGKA_EXAMPLE, doNote: 'C4' });
  });

  it('every game piece is valid music', () => {
    for (const g of GAMES) gamePieces(g).forEach((_, i) => checkPiece(`${g.id}#${i}`, gameScore(g, i, 3)));
  });

  it('random notes never repeat the same note twice in a row', () => {
    const s = parseScore({ notes: randomNotes(['C4', 'D4'], 20, 5) });
    const m = s.events.map((e) => e.pitches[0].midi);
    m.slice(1).forEach((v, i) => expect(v).not.toBe(m[i]));
  });

  it('the angka example is Twinkle Twinkle', () => {
    const tw = parseScore({ angka: ANGKA_EXAMPLE, doNote: 'C4' });
    const song = parseScore(SONGS[0].score);
    expect(targetsOf(tw).map((t) => t.pitches[0])).toEqual(targetsOf(song).slice(0, 14).map((t) => t.pitches[0]));
  });

  it('only uses glyphs that exist', () => {
    for (const [name, g] of Object.entries(GLYPHS)) expect(g.d.length, name).toBeGreaterThan(10);
  });
});
