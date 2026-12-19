//! Turns a stream of microphone samples into note events.
//!
//! Every 16 ms frame: measure loudness, detect the pitch, and run a small state machine:
//! a key press is a sudden rise in loudness followed by two frames with the same stable pitch.
//! A repeated key is a new rise while the same pitch keeps ringing.

use super::chord::ChordChecker;
use super::dsp::{mean_square, Decimator};
use super::pitch::{hz_to_midi, PitchDetector};
use serde::Serialize;
use std::collections::VecDeque;

const PITCH_LEN: usize = 1024;
const CHORD_LEN: usize = 2048;
const HOP: usize = 256;

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum MicEvent {
    #[serde(rename_all = "camelCase")]
    Started { device: String, sample_rate: u32 },
    /// Sent about 30 times a second for the microphone meter and tuner.
    #[serde(rename_all = "camelCase")]
    Level { rms: f32, midi: Option<u8>, cents: f32 },
    #[serde(rename_all = "camelCase")]
    NoteOn { midi: u8, cents: f32 },
    #[serde(rename_all = "camelCase")]
    NoteOff { midi: u8 },
    /// Which of the expected notes are sounding together; `complete` when all of them are.
    #[serde(rename_all = "camelCase")]
    Chord { notes: Vec<u8>, complete: bool },
    #[serde(rename_all = "camelCase")]
    Error { message: String },
}

#[derive(Debug, Clone, Default)]
pub struct TrackerSettings {
    /// 0 = only loud, close playing counts; 1 = very sensitive.
    pub sensitivity: f32,
    /// Notes the lesson waits for. With two or more, the chord check runs.
    pub expected: Vec<u8>,
}

impl TrackerSettings {
    pub fn new(sensitivity: f32) -> Self {
        Self { sensitivity, expected: Vec::new() }
    }
}

pub struct NoteTracker {
    sr: f32,
    decimator: Decimator,
    pitch: PitchDetector,
    chord: ChordChecker,
    scratch: Vec<f32>,
    buf: VecDeque<f32>,
    fresh: usize,
    frame: u64,

    hop_energy: VecDeque<f32>,
    hop_bright: VecDeque<f32>,
    floor: Option<f32>,
    attack_left: u32,
    since_attack: u32,
    refractory: u32,
    candidate: Option<u8>,
    candidate_frames: u32,
    current: Option<u8>,
    /// Recently struck notes that may still sound (sustain pedal, or keys still held).
    rings: Vec<Ring>,
    /// Running estimate of how far the piano is from standard tuning.
    tuning_cents: f32,
    quiet_frames: u32,
    unclear_frames: u32,
    chord_heard: Vec<u8>,
    chord_done: bool,
}

impl NoteTracker {
    pub fn new(input_rate: u32) -> Self {
        let decimator = Decimator::for_rate(input_rate);
        let sr = input_rate as f32 / decimator.factor() as f32;
        Self {
            sr,
            decimator,
            pitch: PitchDetector::new(sr, PITCH_LEN),
            chord: ChordChecker::new(sr, CHORD_LEN),
            scratch: Vec::with_capacity(4096),
            buf: VecDeque::from(vec![0.0; CHORD_LEN]),
            fresh: 0,
            frame: 0,
            hop_energy: VecDeque::from(vec![0.0; 4]),
            hop_bright: VecDeque::from(vec![0.0; 4]),
            floor: None,
            attack_left: 0,
            since_attack: u32::MAX,
            refractory: 0,
            candidate: None,
            candidate_frames: 0,
            current: None,
            rings: Vec::new(),
            tuning_cents: 0.0,
            quiet_frames: 0,
            unclear_frames: 0,
            chord_heard: Vec::new(),
            chord_done: false,
        }
    }

    pub fn push(&mut self, input: &[f32], settings: &TrackerSettings) -> Vec<MicEvent> {
        let mut events = Vec::new();
        self.scratch.clear();
        self.decimator.process(input, &mut self.scratch);
        for i in 0..self.scratch.len() {
            self.buf.pop_front();
            self.buf.push_back(self.scratch[i]);
            self.fresh += 1;
            if self.fresh == HOP {
                self.fresh = 0;
                self.analyse(settings, &mut events);
            }
        }
        events
    }

    fn ring_hz(&self, midi: u8) -> f32 {
        super::pitch::midi_to_hz(midi) * 2f32.powf(self.tuning_cents / 1200.0)
    }

    /// The pitch of a key struck while older notes still ring.
    ///
    /// Comb filters tuned to each ringing note remove it (with its harmonics), so whatever
    /// periodicity is left belongs to the new key. If almost nothing is left, the new key is one
    /// of the ringing notes again (the one whose fundamental grew most), or that note an octave
    /// higher, which only adds energy at its even harmonics.
    fn struck_pitch(&mut self, window: &[f32]) -> Option<u8> {
        let mut residual = window.to_vec();
        for ring in &self.rings {
            let period = self.sr / ring.hz;
            let whole = period.floor() as usize;
            let frac = period - whole as f32;
            if whole + 2 >= residual.len() / 2 {
                continue;
            }
            residual = (whole + 1..residual.len())
                .map(|n| residual[n] - (residual[n - whole] * (1.0 - frac) + residual[n - whole - 1] * frac))
                .collect();
        }
        let left = mean_square(&residual).sqrt();
        let all = mean_square(window).sqrt();
        let found = if left >= 0.3 * all {
            self.pitch.detect(&residual).filter(|p| p.clarity > 0.7).map(|p| hz_to_midi(p.hz).0)
        } else {
            None
        };
        // What is left may only be the upper harmonics a comb could not cancel (real strings are
        // slightly out of tune with themselves). Those point back at a ringing note, not a new one.
        let top = self.rings.iter().map(|r| r.midi).max().unwrap_or(0);
        let leftover = |m: u8| m > top + 24 || self.rings.iter().any(|r| matches!(m as i16 - r.midi as i16, 0 | 12 | 19 | 24));
        if let Some(m) = found.filter(|&m| !leftover(m)) {
            return Some(m);
        }
        // Struck again, or a new key whose partials all coincide with a ringing note's
        // (an octave or a twelfth above it): a comb cannot tell those apart.
        // Compare how much each harmonic of each ringing note grew since just before the strike.
        let mut best: Option<(f32, u8)> = None;
        for (i, ring) in self.rings.iter().enumerate().rev() {
            let now = harmonics(window, ring.hz, self.sr);
            let rise: Vec<Option<f32>> = (0..HARMONICS)
                .map(|k| (ring.pre[k] > 1e-12 && now[k] > 0.0).then(|| (now[k] / ring.pre[k]).ln()))
                .collect();
            let mean = |pick: &dyn Fn(usize) -> bool| -> Option<f32> {
                let v: Vec<f32> = (0..HARMONICS).filter(|&k| pick(k + 1)).filter_map(|k| rise[k]).collect();
                (!v.is_empty()).then(|| v.iter().sum::<f32>() / v.len() as f32)
            };
            let all = mean(&|_| true).unwrap_or(0.0);
            let mut choice = (all, ring.midi);
            let mut clearest = 1.4;
            for (step, up) in [(2usize, 12u8), (3, 19)] {
                if let (Some(inside), Some(outside)) = (mean(&|k| k % step == 0), mean(&|k| k % step != 0)) {
                    // Only that harmonic family grew, clearly, while the rest just kept ringing.
                    if inside - outside > clearest && outside < 0.5 && ring.midi + up <= 108 {
                        clearest = inside - outside;
                        // A jump is rarer than a repeat, so it has to win by a margin.
                        choice = (inside - 0.8, ring.midi + up);
                    }
                }
            }
            // The last key is the usual one to repeat ("twin-kle twin-kle").
            let score = if i + 1 == self.rings.len() { choice.0 + 0.7 } else { choice.0 };
            if best.is_none_or(|b| score > b.0) {
                best = Some((score, choice.1));
            }
        }
        best.map(|b| b.1)
    }

    fn analyse(&mut self, settings: &TrackerSettings, events: &mut Vec<MicEvent>) {
        self.frame += 1;
        let all: Vec<f32> = self.buf.make_contiguous().to_vec();
        let window = &all[CHORD_LEN - PITCH_LEN..];
        let hop = &all[CHORD_LEN - HOP..];
        let rms = mean_square(window).sqrt();
        let energy = mean_square(hop);
        // Energy of the sample-to-sample change: the hammer's click shows up here first.
        let bright = hop.windows(2).map(|w| (w[1] - w[0]).powi(2)).sum::<f32>() / HOP as f32;

        let floor = match self.floor {
            None => rms,
            Some(f) if rms < f => rms,
            Some(f) => f + (rms - f) * 0.0005,
        };
        self.floor = Some(floor);
        let s = settings.sensitivity.clamp(0.0, 1.0);
        let gate = (10f32.powf(-1.5 - 2.5 * s)).max(floor * 3.0);

        // A struck key: this hop is much louder, or much brighter, than the ones before it.
        let before = self.hop_energy.iter().sum::<f32>() / 4.0;
        let before_bright = self.hop_bright.iter().sum::<f32>() / 4.0;
        self.hop_energy.pop_front();
        self.hop_energy.push_back(energy);
        self.hop_bright.pop_front();
        self.hop_bright.push_back(bright);
        self.refractory = self.refractory.saturating_sub(1);
        self.since_attack = self.since_attack.saturating_add(1);
        let louder = energy > 1.8 * before.max(1e-12);
        let brighter = bright > 2.5 * before_bright.max(1e-12) && energy > 1.1 * before;
        if self.refractory == 0 && energy.sqrt() > gate * 1.5 && (louder || brighter) {
            self.attack_left = 8;
            self.since_attack = 0;
            self.candidate_frames = 0; // the window still holds the old note; wait for fresh frames
            for ring in &mut self.rings {
                ring.pre = ring.last;
            }
            self.chord_heard.clear();
            self.chord_done = false;
        }

        let mut cents = 0.0;
        let heard: Option<(u8, Option<f32>)> = if rms <= gate {
            None
        } else if self.attack_left > 0 && !self.rings.is_empty() {
            self.struck_pitch(window).map(|m| (m, None))
        } else {
            self.pitch.detect(window).filter(|p| p.clarity > 0.75).map(|p| {
                let (m, c) = hz_to_midi(p.hz);
                cents = c;
                (m, Some(p.hz))
            })
        };
        // A clean reading of the only ringing note tells us how the piano is tuned.
        if let (Some((m, Some(_))), [ring]) = (heard, self.rings.as_slice()) {
            if ring.midi == m && cents.abs() < 45.0 {
                self.tuning_cents += (cents - self.tuning_cents) * 0.1;
            }
        }
        match heard {
            Some((midi, _)) => {
                if self.candidate == Some(midi) {
                    self.candidate_frames += 1;
                } else {
                    self.candidate = Some(midi);
                    self.candidate_frames = 1;
                }
                self.unclear_frames = 0;
            }
            None => {
                self.candidate_frames = 0;
                self.unclear_frames += 1;
            }
        }

        #[cfg(test)]
        if std::env::var("TRACE").is_ok() {
            eprintln!("f{:3} t{:.3} rms{:.4} gate{:.4} loud{:5.1} bright{:5.1} atk{} ring{:?} heard{:?} cand{:?}x{} cur{:?}",
                self.frame, self.frame as f32 * HOP as f32 / self.sr, rms, gate, energy / before.max(1e-12), bright / before_bright.max(1e-12),
                self.attack_left, self.rings.iter().map(|r| r.midi).collect::<Vec<_>>(), heard.map(|h| h.0), self.candidate, self.candidate_frames, self.current);
        }
        if let (Some(midi), Some(_)) = (self.candidate, heard) {
            let struck = self.attack_left > 0 && self.candidate_frames >= 2;
            // A soft note that crept in without a clear attack, starting from silence.
            let swelled = self.current.is_none() && self.candidate_frames >= 3;
            if struck || swelled {
                if let Some(old) = self.current.take() {
                    events.push(MicEvent::NoteOff { midi: old });
                }
                events.push(MicEvent::NoteOn { midi, cents });
                self.current = Some(midi);
                self.attack_left = 0;
                self.rings.retain(|r| r.midi != midi);
                let hz = self.ring_hz(midi);
                self.rings.push(Ring { midi, hz, pre: [0.0; HARMONICS], last: [0.0; HARMONICS], peak: 0.0, age: 0 });
                if self.rings.len() > 3 {
                    self.rings.remove(0);
                }
                self.refractory = 5;
                self.quiet_frames = 0;
            }
        }
        self.attack_left = self.attack_left.saturating_sub(1);

        let sr = self.sr;
        for ring in &mut self.rings {
            ring.last = harmonics(window, ring.hz, sr);
            ring.peak = ring.peak.max(ring.last.iter().sum());
            ring.age += 1;
        }
        // A note stops needing to be filtered out after about two seconds, in silence, or once its
        // damper has stopped the string (it fell far below its loudest).
        self.rings.retain(|r| r.age < 125 && rms > gate && (r.age < 6 || r.last.iter().sum::<f32>() > 0.03 * r.peak));

        if let Some(midi) = self.current {
            self.quiet_frames = if rms < gate * 0.8 { self.quiet_frames + 1 } else { 0 };
            if self.quiet_frames >= 3 || self.unclear_frames >= 8 {
                events.push(MicEvent::NoteOff { midi });
                self.current = None;
            }
        }

        if settings.expected.len() >= 2 && (3..30).contains(&self.since_attack) && !self.chord_done {
            let notes = self.chord.present(&all, &settings.expected);
            let complete = notes.len() == settings.expected.len();
            if complete || notes != self.chord_heard {
                self.chord_done = complete;
                self.chord_heard = notes.clone();
                events.push(MicEvent::Chord { notes, complete });
            }
        }

        if self.frame % 2 == 0 {
            let midi = self.current.or(heard.map(|h| h.0));
            events.push(MicEvent::Level { rms, midi, cents });
        }
    }
}

struct Ring {
    midi: u8,
    hz: f32,
    /// Harmonic energies in the frame before the latest strike, and in the latest frame.
    pre: [f32; HARMONICS],
    last: [f32; HARMONICS],
    peak: f32,
    age: u32,
}

const HARMONICS: usize = 8;

/// Energy of a note's first eight harmonics (zero above the analysis band).
fn harmonics(x: &[f32], hz: f32, sr: f32) -> [f32; HARMONICS] {
    let mut out = [0.0; HARMONICS];
    for (k, slot) in out.iter_mut().enumerate() {
        let f = (k + 1) as f32 * hz;
        if f < sr * 0.45 {
            *slot = tone_level(x, f, sr).powi(2);
        }
    }
    out
}

fn tone_level(x: &[f32], hz: f32, sr: f32) -> f32 {
    let w = std::f32::consts::TAU * hz / sr;
    let coeff = 2.0 * w.cos();
    let (mut s1, mut s2) = (0.0_f32, 0.0_f32);
    let n = x.len() as f32;
    for (i, &v) in x.iter().enumerate() {
        let hann = 0.5 - 0.5 * (std::f32::consts::TAU * i as f32 / n).cos();
        let s0 = v * hann + coeff * s1 - s2;
        s2 = s1;
        s1 = s0;
    }
    (s1 * s1 + s2 * s2 - coeff * s1 * s2).max(0.0).sqrt()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::audio::synth::{add_noise, add_tone};

    const SR: u32 = 48_000;

    /// Renders (seconds, midi) strikes, then feeds the tracker in 10 ms blocks like a sound card.
    /// Every note keeps ringing, as with the sustain pedal down.
    fn run(strikes: &[(f32, u8)], total: f32, settings: &TrackerSettings, rate: u32) -> Vec<MicEvent> {
        render(strikes, total, settings, rate, None)
    }

    /// Like `run`, but each key is let go after `held` seconds and its damper stops the string.
    fn run_damped(strikes: &[(f32, u8)], total: f32, held: f32) -> Vec<MicEvent> {
        render(strikes, total, &settings(), SR, Some(held))
    }

    fn render(strikes: &[(f32, u8)], total: f32, settings: &TrackerSettings, rate: u32, held: Option<f32>) -> Vec<MicEvent> {
        let sr = rate as f32;
        let mut buf = vec![0.0; (sr * total) as usize];
        for (i, &(at, midi)) in strikes.iter().enumerate() {
            let mut note = vec![0.0; buf.len() - (at * sr) as usize];
            add_tone(&mut note, 0, midi, sr, 0.15, i as u64 + 1);
            if let Some(h) = held {
                for (j, v) in note.iter_mut().enumerate().skip((h * sr) as usize) {
                    *v *= (-(j as f32 / sr - h) * 30.0).exp();
                }
            }
            for (j, v) in note.iter().enumerate() {
                buf[(at * sr) as usize + j] += v;
            }
        }
        add_noise(&mut buf, 0.002, 42);
        let mut t = NoteTracker::new(rate);
        buf.chunks(rate as usize / 100).flat_map(|c| t.push(c, settings)).collect()
    }

    fn onsets(events: &[MicEvent]) -> Vec<u8> {
        events
            .iter()
            .filter_map(|e| match e {
                MicEvent::NoteOn { midi, .. } => Some(*midi),
                _ => None,
            })
            .collect()
    }

    fn settings() -> TrackerSettings {
        TrackerSettings::new(0.5)
    }

    #[test]
    fn follows_a_five_note_melody() {
        let melody = [(0.2, 60), (0.7, 62), (1.2, 64), (1.7, 65), (2.2, 67)];
        assert_eq!(onsets(&run(&melody, 3.0, &settings(), SR)), vec![60, 62, 64, 65, 67]);
    }

    #[test]
    fn counts_each_strike_of_a_repeated_note() {
        let strikes = [(0.2, 64), (0.55, 64), (0.9, 64)];
        assert_eq!(onsets(&run(&strikes, 1.6, &settings(), SR)), vec![64, 64, 64]);
    }

    #[test]
    fn hears_a_new_note_while_the_last_one_still_rings() {
        let strikes = [(0.2, 60), (0.45, 67), (0.7, 64)];
        assert_eq!(onsets(&run(&strikes, 1.5, &settings(), SR)), vec![60, 67, 64]);
    }

    #[test]
    fn hears_an_octave_jump_up_and_down() {
        // As in "happy birth-day dear ...": the finger leaves the key before the jump.
        let strikes = [(0.2, 67), (0.55, 79), (0.9, 67), (1.25, 60), (1.6, 72)];
        assert_eq!(onsets(&run_damped(&strikes, 2.3, 0.3)), vec![67, 79, 67, 60, 72]);
    }

    #[test]
    fn plays_twinkle_twinkle_with_every_note_still_ringing() {
        let tune = [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60];
        let strikes: Vec<(f32, u8)> = tune.iter().enumerate().map(|(i, &m)| (0.2 + i as f32 * 0.32, m)).collect();
        assert_eq!(onsets(&run(&strikes, 5.2, &settings(), SR)), tune.to_vec());
    }

    #[test]
    fn works_at_44_1_khz_and_across_the_range() {
        let strikes: Vec<(f32, u8)> = [36u8, 43, 48, 55, 72, 79, 84].iter().enumerate().map(|(i, &m)| (0.2 + i as f32 * 0.6, m)).collect();
        let settings = settings();
        let events = render(&strikes, 4.6, &settings, 44_100, Some(0.45));
        assert_eq!(onsets(&events), vec![36, 43, 48, 55, 72, 79, 84]);
    }

    #[test]
    fn legato_melody_with_keys_released() {
        let tune = [64, 62, 60, 62, 64, 64, 64, 62, 62, 62, 64, 67, 67]; // Mary had a little lamb
        let strikes: Vec<(f32, u8)> = tune.iter().enumerate().map(|(i, &m)| (0.2 + i as f32 * 0.3, m)).collect();
        assert_eq!(onsets(&run_damped(&strikes, 4.4, 0.27)), tune.to_vec());
    }

    #[test]
    fn hiss_and_claps_are_not_notes() {
        let mut buf = vec![0.0; SR as usize * 2];
        add_noise(&mut buf, 0.003, 5);
        let mut clap = crate::audio::synth::Noise::new(11);
        for v in buf[48_000..48_000 + 960].iter_mut() {
            *v += clap.next() * 0.5;
        }
        let mut t = NoteTracker::new(SR);
        let events: Vec<MicEvent> = buf.chunks(480).flat_map(|c| t.push(c, &settings())).collect();
        assert!(onsets(&events).is_empty(), "{:?}", onsets(&events));
    }

    #[test]
    fn note_off_follows_silence() {
        let sr = SR as f32;
        let mut buf = vec![0.0; (sr * 1.5) as usize];
        add_tone(&mut buf, (0.2 * sr) as usize, 69, sr, 0.15, 3);
        for v in buf[(0.6 * sr) as usize..].iter_mut() {
            *v = 0.0; // the key is let go and the damper stops the string
        }
        add_noise(&mut buf, 0.002, 4);
        let mut t = NoteTracker::new(SR);
        let events: Vec<MicEvent> = buf.chunks(480).flat_map(|c| t.push(c, &settings())).collect();
        assert!(events.contains(&MicEvent::NoteOff { midi: 69 }));
    }

    #[test]
    fn reports_a_complete_chord_only_when_all_notes_sound() {
        let expect = TrackerSettings { sensitivity: 0.5, expected: vec![60, 64, 67] };
        let full = run(&[(0.2, 60), (0.2, 64), (0.2, 67)], 1.0, &expect, SR);
        assert!(full.iter().any(|e| matches!(e, MicEvent::Chord { complete: true, .. })));

        let partial = run(&[(0.2, 60), (0.2, 67)], 1.0, &expect, SR);
        assert!(!partial.iter().any(|e| matches!(e, MicEvent::Chord { complete: true, .. })));
    }

    #[test]
    fn events_serialise_for_the_webview() {
        let json = serde_json::to_string(&MicEvent::NoteOn { midi: 60, cents: 0.0 }).unwrap();
        assert_eq!(json, r#"{"kind":"noteOn","midi":60,"cents":0.0}"#);
    }
}
