//! Downsampling: piano fundamentals stay below 2.1 kHz, so analysis runs at about 16 kHz.

pub struct Decimator {
    factor: usize,
    taps: Vec<f32>,
    history: Vec<f32>,
    pos: usize,
    phase: usize,
}

impl Decimator {
    /// Picks the factor that brings `input_rate` closest to (but not under) 14 kHz.
    pub fn for_rate(input_rate: u32) -> Self {
        Self::new((input_rate as usize / 14_000).max(1))
    }

    pub fn new(factor: usize) -> Self {
        // Windowed-sinc low-pass just under the new Nyquist frequency.
        let len = 16 * factor + 1;
        let cutoff = 0.45 / factor as f32; // cycles per input sample
        let mid = (len / 2) as f32;
        let mut taps: Vec<f32> = (0..len)
            .map(|i| {
                let x = i as f32 - mid;
                let sinc = if x == 0.0 {
                    2.0 * cutoff
                } else {
                    (std::f32::consts::TAU * cutoff * x).sin() / (std::f32::consts::PI * x)
                };
                let w = 0.42 - 0.5 * (std::f32::consts::TAU * i as f32 / (len - 1) as f32).cos()
                    + 0.08 * (2.0 * std::f32::consts::TAU * i as f32 / (len - 1) as f32).cos();
                sinc * w
            })
            .collect();
        let sum: f32 = taps.iter().sum();
        taps.iter_mut().for_each(|t| *t /= sum);
        Self { factor, history: vec![0.0; len], taps, pos: 0, phase: 0 }
    }

    pub fn factor(&self) -> usize {
        self.factor
    }

    pub fn process(&mut self, input: &[f32], out: &mut Vec<f32>) {
        let len = self.taps.len();
        for &s in input {
            self.history[self.pos] = s;
            self.pos = (self.pos + 1) % len;
            self.phase += 1;
            if self.phase == self.factor {
                self.phase = 0;
                if self.factor == 1 {
                    out.push(s);
                    continue;
                }
                let mut acc = 0.0;
                for (k, t) in self.taps.iter().enumerate() {
                    acc += t * self.history[(self.pos + k) % len];
                }
                out.push(acc);
            }
        }
    }
}

pub fn mean_square(x: &[f32]) -> f32 {
    if x.is_empty() {
        return 0.0;
    }
    x.iter().map(|v| v * v).sum::<f32>() / x.len() as f32
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_low_tones_and_removes_high_ones() {
        let sr = 48_000.0;
        let tone = |hz: f32| -> Vec<f32> {
            (0..48_000).map(|i| (std::f32::consts::TAU * hz * i as f32 / sr).sin()).collect()
        };
        let mut d = Decimator::for_rate(48_000);
        assert_eq!(d.factor(), 3);
        let mut out = Vec::new();
        d.process(&tone(440.0), &mut out);
        assert!((mean_square(&out[1000..]) - 0.5).abs() < 0.02);

        let mut d = Decimator::for_rate(48_000);
        let mut out = Vec::new();
        d.process(&tone(12_000.0), &mut out);
        assert!(mean_square(&out[1000..]) < 0.001);
    }
}
