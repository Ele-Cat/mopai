#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod drafts;
mod materials;
mod tray;
mod updates;
use std::{thread, time::Duration};
use tauri::Manager;
use tauri_plugin_window_state::StateFlags;

fn main() {
    // Inspect the actual package marker before initializing GTK on headless hosts.
    #[cfg(target_os = "linux")]
    if std::env::args_os().nth(1).as_deref() == Some(std::ffi::OsStr::new("--package-info")) {
        let (os, arch, package) = updates::desktop_info();
        println!("{os}-{arch}-{package}");
        return;
    }
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            updates::desktop_info,
            updates::restart_after_update,
            updates::installed_copy,
            updates::open_project_page,
            tray::hide_to_tray,
            tray::tray_action,
            drafts::write_draft,
            drafts::startup_draft,
            materials::library_dir,
            materials::library_read,
            materials::library_write,
            materials::library_delete
        ])
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_denylist(&[tray::MENU])
                .with_state_flags(StateFlags::default() - StateFlags::VISIBLE)
                .build(),
        )
        .on_window_event(tray::window_event)
        .setup(|app| {
            if let Err(error) = tray::setup(app) {
                eprintln!("Tray unavailable: {error}");
            }
            // A failed entry script or navigation must not leave an invisible process.
            let handle = app.handle().clone();
            thread::spawn(move || {
                thread::sleep(Duration::from_secs(4));
                if let Some(window) = handle.get_webview_window("main") {
                    if !window.is_visible().unwrap_or(false) && !tray::was_hidden() {
                        let _ = window.show();
                    }
                }
            });
            Ok(())
        })
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .build(tauri::generate_context!())
        .expect("Mopai failed to launch")
        .run(|_app, _event| {
            #[cfg(target_os = "macos")]
            match _event {
                tauri::RunEvent::Opened { urls } => drafts::opened(_app, urls),
                tauri::RunEvent::Reopen { .. } => {
                    tray::restore(_app);
                }
                tauri::RunEvent::ExitRequested {
                    code: None, api, ..
                } => {
                    use tauri::Emitter;
                    if let Some(main) = tray::restore(_app) {
                        api.prevent_exit();
                        let _ = main.emit("tray-action", "quit");
                    }
                }
                _ => {}
            }
        });
}
