import type { ScoreSource } from './music/score';
import type { NoteNames } from './music/theory';

export type Language = 'en' | 'id';
export type Text = Record<Language, string>;

export type MascotId = 'keycap' | 'monkey' | 'panda' | 'frog' | 'elephant';
export type HatId = 'crown' | 'explorer' | 'party' | 'bowtie' | 'glasses' | 'cape';
export type MascotMood = 'idle' | 'happy' | 'excited' | 'oops';

export type PlayMode = 'wait' | 'tempo';

export interface Settings {
  selected_mascot: MascotId;
  equipped_hat: HatId | null;
  language: Language;
  sound_enabled: boolean;
  voice_enabled: boolean;
  note_names: NoteNames;
  mic_device: string | null;
  mic_sensitivity: number;
  strict_octave: boolean;
}

export interface ResultRecord {
  stars: number;
  best_accuracy: number;
  completed_count: number;
}

export interface CustomSong {
  id: string;
  title: string;
  angka: string;
  do_note: string;
  time: [number, number];
  tempo: number;
  lyrics: string;
}

export interface PlayerProgress {
  settings: Settings;
  unlocked_hats: HatId[];
  results: Record<string, ResultRecord>;
  custom_songs: CustomSong[];
}

export interface SaveOutcome {
  progress: PlayerProgress;
  newly_unlocked_hats: HatId[];
  total_stars: number;
}

export interface MascotDef {
  id: MascotId;
  name: Text;
  accent: string;
}

export interface HatDef {
  id: HatId;
  requiredStars: number;
  name: Text;
}

/** One piece to play: a lesson step, a song, or a game round. */
export interface Piece {
  score: ScoreSource;
  mode?: PlayMode;
  /** Show note names under the notes. */
  labels?: boolean;
  fingers?: boolean;
  /** The right note in any octave counts (overrides the setting), for first lessons. */
  anyOctave?: boolean;
}

export interface Lesson extends Piece {
  id: string;
  title: Text;
  /** What the mascot explains before playing. */
  tip: Text;
  /** Instead of a fixed score: random notes from this pool (sight reading). */
  random?: { pool: string[]; count: number; base?: 'q' | 'h' };
}

export interface Unit {
  id: string;
  title: Text;
  subtitle: Text;
  color: string;
  lessons: Lesson[];
}

export interface Song extends Piece {
  id: string;
  title: Text;
  /** 1 easy, 2 medium, 3 harder. */
  level: 1 | 2 | 3;
  origin: Text;
  color: string;
  /** User-added songs can be deleted. */
  custom?: boolean;
}

export interface Summary {
  stars: number;
  accuracy: number;
  notes: number;
  mistakes: number;
  bestStreak: number;
}
