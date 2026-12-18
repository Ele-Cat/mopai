use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{
    menu::MenuBuilder,
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    App, AppHandle, Emitter, Manager, WebviewWindow,
};

const TRAY_ID: &str = "mopai";
const TOOLTIP: &str = "墨排 · MOPAI";
// The startup watchdog must never undo an intentional close during the first 4s.
static WAS_HIDDEN: AtomicBool = AtomicBool::new(false);

pub fn was_hidden() -> bool {
    WAS_HIDDEN.load(Ordering::Relaxed)
}

#[tauri::command]
pub fn hide_to_tray(window: WebviewWindow) -> bool {
    let Some(tray) = window.app_handle().tray_by_id(TRAY_ID) else {
        return false;
    };
    // Explorer can update a registered icon even when its overflow panel is closed.
    #[cfg(windows)]
    if tray.set_tooltip(Some(TOOLTIP)).is_err() {
        return false;
    }
    WAS_HIDDEN.store(true, Ordering::Relaxed);
    window.hide().is_ok()
}

fn restore(app: &AppHandle) -> Option<WebviewWindow> {
    let window = app.get_webview_window("main")?;
    let _ = window.show();
    if window.is_minimized().unwrap_or(false) {
        let _ = window.unminimize();
    }
    let _ = window.set_focus();
    Some(window)
}

pub fn setup(app: &App) -> Result<(), Box<dyn std::error::Error>> {
    let icon = app
        .default_window_icon()
        .ok_or("missing application icon")?;
    let menu = MenuBuilder::new(app)
        .text("open", "打开墨排")
        .text("settings", "偏好设置")
        .separator()
        .text("quit", "退出墨排")
        .build()?;
    TrayIconBuilder::with_id(TRAY_ID)
        .icon(icon.clone())
        .tooltip(TOOLTIP)
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                restore(tray.app_handle());
            }
        })
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => {
                restore(app);
            }
            action @ ("settings" | "quit") => {
                if let Some(window) = restore(app) {
                    let _ = window.emit("tray-action", action);
                }
            }
            _ => {}
        })
        .build(app)?;
    Ok(())
}
