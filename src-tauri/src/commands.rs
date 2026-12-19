use crate::audio::capture::{self, Listener};
use crate::audio::onset::{MicEvent, TrackerSettings};
use crate::state::{load_progress_from_path, save_progress_atomic, CustomSong, PlayerProgress, SaveOutcome, Settings};
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::ipc::Channel;
use tauri::{AppHandle, Manager, State};

pub struct ProgressStore {
    pub path: PathBuf,
    pub state: Mutex<PlayerProgress>,
}

impl ProgressStore {
    pub fn init(app: &AppHandle) -> Self {
        let dir = app.path().app_data_dir().unwrap_or_else(|_| std::env::temp_dir().join("CMJ-Piano"));
        let path = dir.join("progress.json");
        let progress = load_progress_from_path(&path);
        Self { path, state: Mutex::new(progress) }
    }
}

#[derive(Default)]
pub struct MicState(pub Mutex<Option<Listener>>);

fn poisoned<T>(_: T) -> String {
    "app state is unavailable".to_string()
}

#[tauri::command]
pub fn load_progress(store: State<'_, ProgressStore>) -> Result<PlayerProgress, String> {
    Ok(store.state.lock().map_err(poisoned)?.clone())
}

#[tauri::command]
pub fn save_result(store: State<'_, ProgressStore>, id: String, stars: u8, accuracy: f32) -> Result<SaveOutcome, String> {
    let mut guard = store.state.lock().map_err(poisoned)?;
    let newly_unlocked_hats = guard.record_result(id, stars, accuracy);
    save_progress_atomic(&store.path, &guard)?;
    Ok(SaveOutcome { progress: guard.clone(), newly_unlocked_hats, total_stars: guard.total_stars() })
}

#[tauri::command]
pub fn update_settings(store: State<'_, ProgressStore>, settings: Settings) -> Result<PlayerProgress, String> {
    let mut guard = store.state.lock().map_err(poisoned)?;
    guard.update_settings(settings);
    save_progress_atomic(&store.path, &guard)?;
    Ok(guard.clone())
}

#[tauri::command]
pub fn save_custom_song(store: State<'_, ProgressStore>, song: CustomSong) -> Result<PlayerProgress, String> {
    let mut guard = store.state.lock().map_err(poisoned)?;
    guard.save_custom_song(song)?;
    save_progress_atomic(&store.path, &guard)?;
    Ok(guard.clone())
}

#[tauri::command]
pub fn delete_custom_song(store: State<'_, ProgressStore>, id: String) -> Result<PlayerProgress, String> {
    let mut guard = store.state.lock().map_err(poisoned)?;
    guard.delete_custom_song(&id);
    save_progress_atomic(&store.path, &guard)?;
    Ok(guard.clone())
}

#[tauri::command]
pub fn reset_progress(store: State<'_, ProgressStore>) -> Result<PlayerProgress, String> {
    let mut guard = store.state.lock().map_err(poisoned)?;
    // Stars and hats go; settings and the family's own songs stay.
    let settings = guard.settings.clone();
    let custom_songs = guard.custom_songs.clone();
    *guard = PlayerProgress { settings, custom_songs, ..PlayerProgress::default() };
    save_progress_atomic(&store.path, &guard)?;
    Ok(guard.clone())
}

/// Async so the device enumeration runs off the UI thread.
#[tauri::command]
pub async fn list_inputs() -> Vec<String> {
    capture::list_inputs()
}

/// Opens the microphone and streams note events to the page until `stop_listening`.
#[tauri::command]
pub async fn start_listening(
    mic: State<'_, MicState>,
    on_event: Channel<MicEvent>,
    device: Option<String>,
    sensitivity: f32,
) -> Result<(), String> {
    let mut guard = mic.0.lock().map_err(poisoned)?;
    *guard = None; // close any earlier stream first
    let listener = capture::start(device, TrackerSettings::new(sensitivity), move |e| {
        let _ = on_event.send(e);
    })?;
    *guard = Some(listener);
    Ok(())
}

#[tauri::command]
pub fn stop_listening(mic: State<'_, MicState>) -> Result<(), String> {
    *mic.0.lock().map_err(poisoned)? = None;
    Ok(())
}

/// Tells the tracker which notes the lesson waits for (two or more turn on the chord check).
#[tauri::command]
pub fn set_expected(mic: State<'_, MicState>, notes: Vec<u8>) -> Result<(), String> {
    if let Some(l) = mic.0.lock().map_err(poisoned)?.as_ref() {
        l.settings.lock().map_err(poisoned)?.expected = notes;
    }
    Ok(())
}

#[tauri::command]
pub fn set_sensitivity(mic: State<'_, MicState>, sensitivity: f32) -> Result<(), String> {
    if let Some(l) = mic.0.lock().map_err(poisoned)?.as_ref() {
        l.settings.lock().map_err(poisoned)?.sensitivity = sensitivity.clamp(0.0, 1.0);
    }
    Ok(())
}
