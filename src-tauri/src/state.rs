use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::Path;

/// Total stars needed for each hat in the closet.
pub const HAT_MILESTONES: &[(&str, u32)] = &[
    ("crown", 3),
    ("explorer", 9),
    ("party", 18),
    ("bowtie", 30),
    ("glasses", 45),
    ("cape", 63),
];

const MASCOTS: &[&str] = &["keycap", "monkey", "panda", "frog", "elephant"];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ResultRecord {
    pub stars: u8,
    pub best_accuracy: f32,
    pub completed_count: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct Settings {
    pub selected_mascot: String,
    pub equipped_hat: Option<String>,
    pub language: String,
    pub sound_enabled: bool,
    pub voice_enabled: bool,
    /// "letters" (C D E) or "solfege" (Do Re Mi).
    pub note_names: String,
    pub mic_device: Option<String>,
    /// 0..1, how quiet a note may be and still count.
    pub mic_sensitivity: f32,
    /// When false, the right note in another octave also counts (kind to small keyboards).
    pub strict_octave: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            selected_mascot: "keycap".into(),
            equipped_hat: None,
            language: "id".into(),
            sound_enabled: true,
            voice_enabled: true,
            note_names: "letters".into(),
            mic_device: None,
            mic_sensitivity: 0.5,
            strict_octave: false,
        }
    }
}

/// A song typed in by a parent in not angka (numbered notation).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CustomSong {
    pub id: String,
    pub title: String,
    pub angka: String,
    pub do_note: String,
    pub time: (u8, u8),
    pub tempo: u16,
    #[serde(default)]
    pub lyrics: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(default)]
pub struct PlayerProgress {
    pub settings: Settings,
    pub unlocked_hats: Vec<String>,
    /// Keyed by "lesson-*", "song-*", "custom-*" or "game-*".
    pub results: HashMap<String, ResultRecord>,
    pub custom_songs: Vec<CustomSong>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct SaveOutcome {
    pub progress: PlayerProgress,
    pub newly_unlocked_hats: Vec<String>,
    pub total_stars: u32,
}

impl PlayerProgress {
    pub fn total_stars(&self) -> u32 {
        self.results.values().map(|r| r.stars as u32).sum()
    }

    pub fn record_result(&mut self, id: String, stars: u8, accuracy: f32) -> Vec<String> {
        let entry = self.results.entry(id).or_insert(ResultRecord { stars: 0, best_accuracy: 0.0, completed_count: 0 });
        entry.stars = entry.stars.max(stars.min(3));
        entry.best_accuracy = entry.best_accuracy.max(accuracy.clamp(0.0, 100.0));
        entry.completed_count = entry.completed_count.saturating_add(1);

        let total = self.total_stars();
        let mut newly = Vec::new();
        for (hat, needed) in HAT_MILESTONES {
            if total >= *needed && !self.unlocked_hats.iter().any(|h| h == hat) {
                self.unlocked_hats.push((*hat).to_string());
                newly.push((*hat).to_string());
            }
        }
        newly
    }

    /// Adds or replaces a custom song. Ids must start with "custom-" and texts stay a sane size.
    pub fn save_custom_song(&mut self, song: CustomSong) -> Result<(), String> {
        if !song.id.starts_with("custom-") || song.id.len() > 64 {
            return Err("invalid song id".into());
        }
        if song.title.trim().is_empty() || song.title.len() > 80 || song.angka.len() > 8000 || song.lyrics.len() > 8000 {
            return Err("song is empty or too long".into());
        }
        self.custom_songs.retain(|s| s.id != song.id);
        self.custom_songs.push(song);
        Ok(())
    }

    pub fn delete_custom_song(&mut self, id: &str) {
        self.custom_songs.retain(|s| s.id != id);
        self.results.remove(id);
    }

    /// Applies new settings, keeping only values the app knows about.
    pub fn update_settings(&mut self, next: Settings) {
        let s = &mut self.settings;
        if MASCOTS.contains(&next.selected_mascot.as_str()) {
            s.selected_mascot = next.selected_mascot;
        }
        s.equipped_hat = next.equipped_hat.filter(|h| self.unlocked_hats.contains(h));
        if matches!(next.language.as_str(), "en" | "id") {
            s.language = next.language;
        }
        if matches!(next.note_names.as_str(), "letters" | "solfege") {
            s.note_names = next.note_names;
        }
        s.sound_enabled = next.sound_enabled;
        s.voice_enabled = next.voice_enabled;
        s.mic_device = next.mic_device;
        s.mic_sensitivity = if next.mic_sensitivity.is_finite() { next.mic_sensitivity.clamp(0.0, 1.0) } else { 0.5 };
        s.strict_octave = next.strict_octave;
    }
}

pub fn load_progress_from_path(path: &Path) -> PlayerProgress {
    fs::read_to_string(path)
        .ok()
        .and_then(|c| serde_json::from_str(&c).ok())
        .unwrap_or_default()
}

pub fn save_progress_atomic(path: &Path, progress: &PlayerProgress) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("failed to create app data dir: {e}"))?;
    }
    let tmp = path.with_extension("json.tmp");
    let json = serde_json::to_string_pretty(progress).map_err(|e| format!("failed to serialize progress: {e}"))?;
    fs::write(&tmp, json).map_err(|e| format!("failed to write progress: {e}"))?;
    fs::rename(&tmp, path).map_err(|e| format!("failed to save progress: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_best_result_and_unlocks_hats() {
        let mut p = PlayerProgress::default();
        assert_eq!(p.record_result("lesson-1".into(), 3, 96.0), vec!["crown".to_string()]);
        assert!(p.record_result("lesson-1".into(), 1, 50.0).is_empty());
        let rec = &p.results["lesson-1"];
        assert_eq!((rec.stars, rec.best_accuracy, rec.completed_count), (3, 96.0, 2));
        assert_eq!(p.record_result("song-twinkle".into(), 9, 100.0), Vec::<String>::new());
        assert_eq!(p.total_stars(), 6);
    }

    #[test]
    fn settings_reject_unknown_values() {
        let mut p = PlayerProgress::default();
        p.update_settings(Settings {
            selected_mascot: "dragon".into(),
            equipped_hat: Some("crown".into()),
            language: "fr".into(),
            note_names: "solfege".into(),
            mic_sensitivity: 7.0,
            ..Settings::default()
        });
        assert_eq!(p.settings.selected_mascot, "keycap");
        assert_eq!(p.settings.equipped_hat, None, "hat is still locked");
        assert_eq!(p.settings.language, "id");
        assert_eq!(p.settings.note_names, "solfege");
        assert_eq!(p.settings.mic_sensitivity, 1.0);
    }

    #[test]
    fn custom_songs_are_checked_replaced_and_deleted() {
        let mut p = PlayerProgress::default();
        let song = CustomSong {
            id: "custom-1".into(),
            title: "Lagu".into(),
            angka: "1 2 3".into(),
            do_note: "C4".into(),
            time: (4, 4),
            tempo: 90,
            lyrics: String::new(),
        };
        assert!(p.save_custom_song(CustomSong { id: "song-x".into(), ..song.clone() }).is_err());
        p.save_custom_song(song.clone()).unwrap();
        p.save_custom_song(CustomSong { title: "Baru".into(), ..song.clone() }).unwrap();
        assert_eq!(p.custom_songs.len(), 1);
        assert_eq!(p.custom_songs[0].title, "Baru");
        p.record_result("custom-1".into(), 2, 80.0);
        p.delete_custom_song("custom-1");
        assert!(p.custom_songs.is_empty() && p.results.is_empty());
    }

    #[test]
    fn save_load_and_corrupt_file_fallback() {
        let path = std::env::temp_dir().join(format!("cmj-piano-test-{}.json", std::process::id()));
        let mut p = PlayerProgress::default();
        p.record_result("game-race".into(), 2, 88.0);
        save_progress_atomic(&path, &p).unwrap();
        assert_eq!(load_progress_from_path(&path), p);
        fs::write(&path, "{broken").unwrap();
        assert_eq!(load_progress_from_path(&path), PlayerProgress::default());
        let _ = fs::remove_file(&path);
    }
}
