//! Microphone capture with cpal. One worker thread owns the input stream and the note tracker.

use super::onset::{MicEvent, NoteTracker, TrackerSettings};
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{FromSample, Sample, SizedSample};
use std::sync::mpsc::{self, RecvTimeoutError};
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;
use std::time::Duration;

pub struct Listener {
    stop: mpsc::Sender<()>,
    thread: Option<JoinHandle<()>>,
    pub settings: Arc<Mutex<TrackerSettings>>,
}

impl Drop for Listener {
    fn drop(&mut self) {
        let _ = self.stop.send(());
        if let Some(t) = self.thread.take() {
            let _ = t.join();
        }
    }
}

/// Human-readable name of a device (cpal 0.18 replaced `Device::name` with `description`).
fn label(d: &cpal::Device) -> Option<String> {
    d.description().ok().map(|desc| desc.name().to_string())
}

pub fn list_inputs() -> Vec<String> {
    cpal::default_host()
        .input_devices()
        .map(|devices| devices.filter_map(|d| label(&d)).collect())
        .unwrap_or_default()
}

/// Opens the microphone (by name, or the system default) and starts sending events.
pub fn start<F>(device_name: Option<String>, settings: TrackerSettings, emit: F) -> Result<Listener, String>
where
    F: Fn(MicEvent) + Send + 'static,
{
    #[cfg(target_os = "ios")]
    super::ios_session::activate()?;

    let settings = Arc::new(Mutex::new(settings));
    let shared = settings.clone();
    let (stop_tx, stop_rx) = mpsc::channel::<()>();
    let (ready_tx, ready_rx) = mpsc::channel::<Result<(), String>>();

    let thread = std::thread::spawn(move || {
        let (data_tx, data_rx) = mpsc::channel::<Vec<f32>>();
        let opened = open(device_name, data_tx);
        let (stream, name, rate) = match opened {
            Ok(v) => v,
            Err(e) => {
                let _ = ready_tx.send(Err(e));
                return;
            }
        };
        let _ = ready_tx.send(Ok(()));
        emit(MicEvent::Started { device: name, sample_rate: rate });
        let mut tracker = NoteTracker::new(rate);
        loop {
            match stop_rx.try_recv() {
                Ok(()) | Err(mpsc::TryRecvError::Disconnected) => break,
                Err(mpsc::TryRecvError::Empty) => {}
            }
            match data_rx.recv_timeout(Duration::from_millis(100)) {
                Ok(chunk) => {
                    let current = shared.lock().map(|s| s.clone()).unwrap_or_default();
                    for event in tracker.push(&chunk, &current) {
                        emit(event);
                    }
                }
                Err(RecvTimeoutError::Timeout) => {}
                Err(RecvTimeoutError::Disconnected) => {
                    emit(MicEvent::Error { message: "microphone stream stopped".into() });
                    break;
                }
            }
        }
        drop(stream);
    });

    match ready_rx.recv() {
        Ok(Ok(())) => Ok(Listener { stop: stop_tx, thread: Some(thread), settings }),
        Ok(Err(e)) => {
            let _ = thread.join();
            Err(e)
        }
        Err(_) => Err("microphone thread ended unexpectedly".into()),
    }
}

fn open(device_name: Option<String>, tx: mpsc::Sender<Vec<f32>>) -> Result<(cpal::Stream, String, u32), String> {
    let host = cpal::default_host();
    let device = match device_name {
        Some(want) => host
            .input_devices()
            .map_err(|e| e.to_string())?
            .find(|d| label(d).is_some_and(|n| n == want))
            .or_else(|| host.default_input_device()),
        None => host.default_input_device(),
    }
    .ok_or_else(|| "no microphone found".to_string())?;
    let name = label(&device).unwrap_or_else(|| "Microphone".into());
    let supported = device.default_input_config().map_err(|e| format!("microphone unavailable: {e}"))?;
    let rate = supported.sample_rate();
    let config: cpal::StreamConfig = supported.config();
    let stream = match supported.sample_format() {
        cpal::SampleFormat::F32 => build::<f32>(&device, &config, tx),
        cpal::SampleFormat::I16 => build::<i16>(&device, &config, tx),
        cpal::SampleFormat::U16 => build::<u16>(&device, &config, tx),
        cpal::SampleFormat::I32 => build::<i32>(&device, &config, tx),
        other => return Err(format!("unsupported microphone sample format {other:?}")),
    }?;
    stream.play().map_err(|e| format!("could not start microphone: {e}"))?;
    Ok((stream, name, rate))
}

fn build<T>(device: &cpal::Device, config: &cpal::StreamConfig, tx: mpsc::Sender<Vec<f32>>) -> Result<cpal::Stream, String>
where
    T: SizedSample,
    f32: FromSample<T>,
{
    let channels = config.channels.max(1) as usize;
    device
        .build_input_stream(
            config.clone(),
            move |data: &[T], _| {
                // Mix all channels down to mono.
                let mono: Vec<f32> = data
                    .chunks(channels)
                    .map(|frame| frame.iter().map(|&s| f32::from_sample(s)).sum::<f32>() / channels as f32)
                    .collect();
                let _ = tx.send(mono);
            },
            |err| eprintln!("microphone error: {err}"),
            None,
        )
        .map_err(|e| format!("could not open microphone: {e}"))
}

#[cfg(test)]
mod tests {
    /// cpal 0.16 crashed (SIGSEGV writing to 0x4) while enumerating devices on macOS in
    /// optimised builds. Enumerating must work, even when the machine has no microphone.
    #[test]
    fn listing_inputs_does_not_crash() {
        let names = super::list_inputs();
        assert!(names.iter().all(|n| !n.is_empty()));
    }
}
