mod audio;
mod commands;
mod state;

use commands::*;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let store = ProgressStore::init(app.handle());
            app.manage(store);
            app.manage(MicState::default());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_progress,
            save_result,
            update_settings,
            reset_progress,
            save_custom_song,
            delete_custom_song,
            list_inputs,
            start_listening,
            stop_listening,
            set_expected,
            set_sensitivity
        ])
        .run(tauri::generate_context!())
        .expect("error while running CMJ-Piano");
}
