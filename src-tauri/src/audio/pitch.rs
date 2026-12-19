//! Monophonic pitch detection with the McLeod Pitch Method (normalised square difference function).

/// Lowest and highest fundamental the detector looks for (A1 to C7).
pub const MIN_HZ: f32 = 55.0;
pub const MAX_HZ: f32 = 2100.0;

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Pitch {
    pub hz: f32,
    /// 0..1, how periodic the window is. Piano tones are usually above 0.85.
    pub clarity: f32,
}

pub struct PitchDetector {
    sample_rate: f32,
    nsdf: Vec<f32>,
}

impl PitchDetector {
    pub fn new(sample_rate: f32, window: usize) -> Self {
        Self { sample_rate, nsdf: vec![0.0; window] }
    }

    pub fn detect(&mut self, x: &[f32]) -> Option<Pitch> {
        let n = x.len();
        let max_tau = ((self.sample_rate / MIN_HZ) as usize).min(n / 2);
        let min_tau = ((self.sample_rate / MAX_HZ) as usize).max(2);
        if max_tau <= min_tau + 2 {
            return None;
        }
        let nsdf = &mut self.nsdf[..max_tau];

        // m(tau) = sum over the overlap of x[i]^2 + x[i+tau]^2, updated incrementally.
        let mut m: f32 = 2.0 * x.iter().map(|v| v * v).sum::<f32>();
        if m < 1e-9 {
            return None;
        }
        for tau in 0..max_tau {
            if tau > 0 {
                m -= x[tau - 1] * x[tau - 1] + x[n - tau] * x[n - tau];
            }
            let acf: f32 = x[..n - tau].iter().zip(&x[tau..]).map(|(a, b)| a * b).sum();
            nsdf[tau] = if m > 1e-9 { 2.0 * acf / m } else { 0.0 };
        }

        // Key maxima: the highest point between each positive-going and negative-going zero crossing.
        let mut peaks: Vec<usize> = Vec::new();
        let mut tau = 1;
        while tau < max_tau && nsdf[tau] > 0.0 {
            tau += 1; // skip the lobe around zero lag
        }
        while tau < max_tau {
            while tau < max_tau && nsdf[tau] <= 0.0 {
                tau += 1;
            }
            let mut best: Option<usize> = None;
            while tau < max_tau && nsdf[tau] > 0.0 {
                if best.is_none_or(|b| nsdf[tau] > nsdf[b]) {
                    best = Some(tau);
                }
                tau += 1;
            }
            if let Some(b) = best {
                // a lobe cut off by the end of the search range is not a real maximum
                if tau < max_tau && b >= min_tau {
                    peaks.push(b);
                }
            }
        }
        let highest = peaks.iter().map(|&p| nsdf[p]).fold(0.0_f32, f32::max);
        if highest <= 0.0 {
            return None;
        }
        let chosen = *peaks.iter().find(|&&p| nsdf[p] >= 0.88 * highest)?;

        // Parabolic interpolation around the chosen lag.
        let (a, b, c) = (nsdf[chosen - 1], nsdf[chosen], nsdf[(chosen + 1).min(max_tau - 1)]);
        let denom = a - 2.0 * b + c;
        let shift = if denom.abs() > 1e-9 { 0.5 * (a - c) / denom } else { 0.0 };
        let period = chosen as f32 + shift.clamp(-0.5, 0.5);
        let clarity = (b - 0.25 * (a - c) * shift).min(1.0);
        Some(Pitch { hz: self.sample_rate / period, clarity })
    }
}

/// Nearest MIDI note and the offset from it in cents.
pub fn hz_to_midi(hz: f32) -> (u8, f32) {
    let exact = 69.0 + 12.0 * (hz / 440.0).log2();
    let midi = exact.round();
    (midi.clamp(0.0, 127.0) as u8, (exact - midi) * 100.0)
}

pub fn midi_to_hz(midi: u8) -> f32 {
    440.0 * 2f32.powf((midi as f32 - 69.0) / 12.0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::audio::synth::piano_tone;

    #[test]
    fn midi_conversion_round_trips() {
        for midi in 21..=108u8 {
            let (m, cents) = hz_to_midi(midi_to_hz(midi));
            assert_eq!(m, midi);
            assert!(cents.abs() < 0.5);
        }
    }

    #[test]
    fn finds_every_note_from_c2_to_c6_in_a_piano_tone() {
        let sr = 16_000.0;
        let mut d = PitchDetector::new(sr, 1024);
        for midi in 36..=84u8 {
            let tone = piano_tone(midi, sr, 0.25, 0.4, midi as u64);
            let window = &tone[800..800 + 1024];
            let p = d.detect(window).unwrap_or_else(|| panic!("no pitch for {midi}"));
            assert_eq!(hz_to_midi(p.hz).0, midi, "midi {midi} read as {} Hz", p.hz);
            assert!(p.clarity > 0.8, "midi {midi} clarity {}", p.clarity);
        }
    }

    #[test]
    fn silence_has_no_pitch() {
        let mut d = PitchDetector::new(16_000.0, 1024);
        assert_eq!(d.detect(&vec![0.0; 1024]), None);
    }
}
