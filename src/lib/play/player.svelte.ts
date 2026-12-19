/**
 * Runs one play-through for a screen: listens to notes, drives the session, the tempo clock,
 * the "listen first" demo and all the little feedback (ghost notes, key flashes).
 * Must be created while a component initialises (it uses $effect and onDestroy).
 */
import { onDestroy } from 'svelte';
import { playClick, playGood, playOops, playPiano } from '../audio';
import { held, onNote, setExpected, type NoteEvent } from '../input/noteInput.svelte';
import { barBeats, type Score } from '../music/score';
import type { PlayMode, Summary } from '../types';
import { chordHeard, createSession, currentTarget, noteOn, summarize, tick, type Outcome, type SessionState } from './session';

export interface PlayerOptions {
  score: Score;
  mode: PlayMode;
  strictOctave: boolean;
  sound: () => boolean;
  /** Tempo multiplier, read when the clock starts. */
  speed?: () => number;
  onOutcome?: (outcome: Outcome, s: SessionState) => void;
  onDone?: (summary: Summary) => void;
}

export function createPlayer(opts: PlayerOptions) {
  let score = opts.score;
  let mode = $state<PlayMode>(opts.mode);
  let session = $state.raw<SessionState>(createSession(score, opts.mode, opts.strictOctave));
  let ghost = $state<{ midi: number; id: number } | null>(null);
  let goodKey = $state<number | null>(null);
  let wrongKey = $state<number | null>(null);
  let heardChord = $state<number[]>([]);
  /** Tempo clock in beats; negative during the count-in. */
  let beat = $state(0);
  let running = $state(false);
  /** Event index the demo is playing (null when no demo). */
  let demoAt = $state<number | null>(null);
  let locked = $state(false);

  let raf: number | null = null;
  let demoTimers: ReturnType<typeof setTimeout>[] = [];
  const flashTimers = new Map<string, ReturnType<typeof setTimeout>>();
  let ghostId = 0;
  let finished = false;

  function flash(name: string, ms: number, fn: () => void) {
    clearTimeout(flashTimers.get(name));
    flashTimers.set(name, setTimeout(fn, ms));
  }

  function apply(next: SessionState, outcome: Outcome, midi: number | null) {
    session = next;
    if (outcome === 'good') {
      playGood(opts.sound());
      if (midi !== null) {
        goodKey = midi;
        flash('good', 350, () => (goodKey = null));
      }
      ghost = null;
    } else if (outcome === 'wrong' && midi !== null) {
      playOops(opts.sound());
      wrongKey = midi;
      ghost = { midi, id: ++ghostId };
      flash('wrong', 600, () => (wrongKey = null));
      flash('ghost', 900, () => (ghost = null));
    }
    opts.onOutcome?.(outcome, next);
    if (next.done && !finished) {
      finished = true;
      stopClock();
      opts.onDone?.(summarize(next));
    }
  }

  function handle(e: NoteEvent) {
    if (locked || finished || demoAt !== null) return;
    if (mode === 'tempo' && !running) return;
    if (e.type === 'on') {
      if (e.source !== 'mic') playPiano(e.midi, 0.6, opts.sound());
      const r = noteOn(session, e.midi, e.source, held.notes.filter((n) => n !== e.midi), beat);
      apply(r.state, r.outcome, e.midi);
    } else if (e.type === 'chord') {
      heardChord = e.notes;
      flash('chord', 1200, () => (heardChord = []));
      const r = chordHeard(session, e.complete);
      if (r.outcome !== 'ignored') apply(r.state, r.outcome, null);
    }
  }

  const unsubscribe = onNote(handle);

  // The microphone runs its chord check only while a chord is waiting.
  $effect(() => {
    const t = currentTarget(session);
    setExpected(t && t.pitches.length > 1 ? t.pitches : []);
  });

  function secondsPerBeat() {
    return 60 / (score.tempo * (opts.speed?.() ?? 1));
  }

  /** Tempo mode: one bar of clicks, then the music runs. */
  function startClock() {
    if (running) return;
    const spb = secondsPerBeat();
    const bar = barBeats(score.time);
    const countIn = Math.max(2, Math.round(bar));
    const t0 = performance.now() + countIn * spb * 1000;
    let lastClick = Math.floor(-countIn) - 1;
    running = true;
    const loop = (now: number) => {
      beat = (now - t0) / 1000 / spb;
      const whole = Math.floor(beat + 0.001);
      if (whole > lastClick) {
        lastClick = whole;
        const inBar = whole < 0 ? whole + countIn : (whole - score.pickup + bar * 100) % bar;
        playClick(Math.abs(inBar) < 0.01, opts.sound());
      }
      const next = tick(session, beat);
      if (next !== session) apply(next, 'ignored', null);
      if (running) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function stopClock() {
    running = false;
    if (raf !== null) cancelAnimationFrame(raf);
    raf = null;
  }

  function stopDemo() {
    demoTimers.forEach(clearTimeout);
    demoTimers = [];
    demoAt = null;
  }

  /**
   * Plays targets [from, to) at the score's tempo, moving the highlight along.
   * Resolves when the last note has finished.
   */
  function playDemo(from = 0, to = session.targets.length): Promise<void> {
    stopDemo();
    const spb = secondsPerBeat();
    const targets = session.targets.slice(from, to);
    if (!targets.length) return Promise.resolve();
    const origin = targets[0].start;
    return new Promise((resolve) => {
      targets.forEach((t) => {
        const at = (t.start - origin) * spb * 1000;
        demoTimers.push(
          setTimeout(() => {
            demoAt = t.event;
            t.pitches.forEach((m) => playPiano(m, Math.min(1.2, t.beats * spb * 0.95), true));
          }, at)
        );
      });
      const last = targets[targets.length - 1];
      demoTimers.push(
        setTimeout(() => {
          demoAt = null;
          resolve();
        }, (last.start - origin + last.beats) * spb * 1000 + 250)
      );
    });
  }

  /** Start over, possibly in the other mode or with another score. */
  function reset(next: PlayMode = mode, nextScore: Score = score) {
    score = nextScore;
    stopClock();
    stopDemo();
    mode = next;
    finished = false;
    beat = 0;
    ghost = null;
    session = createSession(score, next, opts.strictOctave);
  }

  onDestroy(() => {
    unsubscribe();
    stopClock();
    stopDemo();
    flashTimers.forEach(clearTimeout);
    setExpected([]);
  });

  return {
    get session() {
      return session;
    },
    get mode() {
      return mode;
    },
    get ghost() {
      return ghost;
    },
    get goodKey() {
      return goodKey;
    },
    get wrongKey() {
      return wrongKey;
    },
    get heardChord() {
      return heardChord;
    },
    get beat() {
      return beat;
    },
    get running() {
      return running;
    },
    get demoAt() {
      return demoAt;
    },
    get locked() {
      return locked;
    },
    set locked(v: boolean) {
      locked = v;
    },
    /** The event index to highlight on the staff. */
    get highlight(): number | null {
      return demoAt ?? currentTarget(session)?.event ?? null;
    },
    startClock,
    stopClock,
    reset,
    playDemo,
    stopDemo,
  };
}

export type Player = ReturnType<typeof createPlayer>;
