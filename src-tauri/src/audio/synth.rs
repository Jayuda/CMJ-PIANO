//! Test-only piano-like tones: a hammer click, slightly stretched harmonics and a decay.

use super::pitch::midi_to_hz;

pub struct Noise(u64);

impl Noise {
    pub fn new(seed: u64) -> Self {
        Self(seed.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407))
    }
    /// Uniform in -1..1.
    pub fn next(&mut self) -> f32 {
        self.0 = self.0.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
        ((self.0 >> 33) as f32 / (1u64 << 31) as f32) - 1.0
    }
}

/// One struck note of `seconds` length.
pub fn piano_tone(midi: u8, sr: f32, amp: f32, seconds: f32, seed: u64) -> Vec<f32> {
    let n = (sr * seconds) as usize;
    let mut out = vec![0.0; n];
    add_tone(&mut out, 0, midi, sr, amp, seed);
    out
}

/// Mixes one struck note into `buf` starting at sample `at`.
pub fn add_tone(buf: &mut [f32], at: usize, midi: u8, sr: f32, amp: f32, seed: u64) {
    let f0 = midi_to_hz(midi);
    let mut noise = Noise::new(seed);
    // Low piano strings have a weak fundamental; the ear (and MPM) fills it in from the harmonics.
    let fundamental = if midi < 48 { 0.35 } else { 1.0 };
    let inharmonicity = 0.0003;
    let harmonics: Vec<(f32, f32, f32)> = (1..=10)
        .map(|k| {
            let k = k as f32;
            let f = k * f0 * (1.0 + inharmonicity * k * k).sqrt();
            let a = if k == 1.0 { fundamental } else { 1.0 / k.powf(1.2) };
            let decay = 1.2 + 0.6 * k;
            (f, a, decay)
        })
        .filter(|(f, _, _)| *f < sr * 0.45)
        .collect();
    let norm: f32 = harmonics.iter().map(|h| h.1).sum();
    let start = at.min(buf.len());
    for (i, slot) in buf[start..].iter_mut().enumerate() {
        let t = i as f32 / sr;
        let attack = (t / 0.004).min(1.0);
        let mut v = 0.0;
        for &(f, a, d) in &harmonics {
            v += a * (std::f32::consts::TAU * f * t).sin() * (-d * t).exp();
        }
        let hammer = if t < 0.01 { noise.next() * 0.3 * (1.0 - t / 0.01) } else { 0.0 };
        *slot += amp * (attack * v / norm + hammer);
    }
}

/// Background hiss added to a whole buffer.
pub fn add_noise(buf: &mut [f32], amp: f32, seed: u64) {
    let mut noise = Noise::new(seed);
    for v in buf.iter_mut() {
        *v += noise.next() * amp;
    }
}
