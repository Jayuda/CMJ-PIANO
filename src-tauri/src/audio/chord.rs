//! Checks whether the notes a lesson asks for are sounding together.
//! It does not try to name any chord: it only answers "are these notes here?".

use super::pitch::midi_to_hz;

const LOW: u8 = 33; // A1
const HIGH: u8 = 108; // C8, so that harmonics of the top notes are measured too

pub struct ChordChecker {
    sample_rate: f32,
    window: Vec<f32>,
    scratch: Vec<f32>,
    mags: Vec<f32>,
}

impl ChordChecker {
    pub fn new(sample_rate: f32, len: usize) -> Self {
        let window = (0..len)
            .map(|i| 0.5 - 0.5 * (std::f32::consts::TAU * i as f32 / (len - 1) as f32).cos())
            .collect();
        Self { sample_rate, window, scratch: vec![0.0; len], mags: vec![0.0; (HIGH - LOW + 1) as usize] }
    }

    fn mag(&self, midi: u8) -> f32 {
        if (LOW..=HIGH).contains(&midi) {
            self.mags[(midi - LOW) as usize]
        } else {
            0.0
        }
    }

    /// The expected notes that are clearly present in `x` (which must be `len()` samples).
    pub fn present(&mut self, x: &[f32], expected: &[u8]) -> Vec<u8> {
        for (s, (v, w)) in self.scratch.iter_mut().zip(x.iter().zip(&self.window)) {
            *s = v * w;
        }
        let nyquist = self.sample_rate / 2.0;
        for midi in LOW..=HIGH {
            let hz = midi_to_hz(midi);
            self.mags[(midi - LOW) as usize] = if hz < nyquist * 0.95 { goertzel(&self.scratch, hz, self.sample_rate) } else { 0.0 };
        }
        let loudest = self.mags.iter().cloned().fold(0.0_f32, f32::max);
        if loudest <= 1e-6 {
            return Vec::new();
        }
        expected
            .iter()
            .copied()
            .filter(|&n| {
                // A note counts through its fundamental or, for weak low strings, its second harmonic.
                let own = self.mag(n).max(0.8 * self.mag(n.saturating_add(12)));
                let neighbours = self.mag(n.saturating_sub(1)).max(self.mag(n + 1));
                own > 0.12 * loudest && self.mag(n) > 1.15 * neighbours
            })
            .collect()
    }
}

fn goertzel(x: &[f32], hz: f32, sr: f32) -> f32 {
    let w = std::f32::consts::TAU * hz / sr;
    let coeff = 2.0 * w.cos();
    let (mut s1, mut s2) = (0.0_f32, 0.0_f32);
    for &v in x {
        let s0 = v + coeff * s1 - s2;
        s2 = s1;
        s1 = s0;
    }
    (s1 * s1 + s2 * s2 - coeff * s1 * s2).max(0.0).sqrt() / x.len() as f32
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::audio::synth::{add_noise, add_tone};

    fn chord(notes: &[u8]) -> Vec<f32> {
        let sr = 16_000.0;
        let mut buf = vec![0.0; 4000];
        for (i, &n) in notes.iter().enumerate() {
            add_tone(&mut buf, 0, n, sr, 0.2, i as u64 + 7);
        }
        add_noise(&mut buf, 0.002, 99);
        buf[1000..1000 + 2048].to_vec()
    }

    fn check(played: &[u8], expected: &[u8]) -> Vec<u8> {
        ChordChecker::new(16_000.0, 2048).present(&chord(played), expected)
    }

    #[test]
    fn hears_the_three_major_triads() {
        for triad in [[60, 64, 67], [65, 69, 72], [67, 71, 74], [55, 59, 62]] {
            assert_eq!(check(&triad, &triad), triad.to_vec(), "triad {triad:?}");
        }
    }

    #[test]
    fn notices_a_missing_or_wrong_note() {
        assert_eq!(check(&[60, 67], &[60, 64, 67]), vec![60, 67]);
        let wrong = check(&[65, 69, 72], &[60, 64, 67]);
        assert!(!wrong.contains(&64) && !wrong.contains(&67), "F major mistaken for C major: {wrong:?}");
    }

    #[test]
    fn hears_intervals() {
        assert_eq!(check(&[60, 64], &[60, 64]), vec![60, 64]);
        assert_eq!(check(&[60, 67], &[60, 67]), vec![60, 67]);
    }
}
