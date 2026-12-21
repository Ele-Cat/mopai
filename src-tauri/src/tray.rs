use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{
    tray::TrayIconBuilder, App, AppHandle, Emitter, Manager, WebviewWindow, Window, WindowEvent,
};
#[cfg(windows)]
use tauri::{
    tray::{MouseButton, MouseButtonState, TrayIconEvent},
    PhysicalPosition, WebviewUrl, WebviewWindowBuilder,
};

pub const MENU: &str = "tray-menu";
#[cfg(windows)]
const MENU_WIDTH: f64 = 136.0; // 116px menu + 10px on each side for the shadow
#[cfg(windows)]
const MENU_HEIGHT: f64 = 131.0;
const TRAY_ID: &str = "mopai";
const TOOLTIP: &str = "墨排 · MOPAI";
// The startup watchdog must never undo an intentional close during the first 4s.
static WAS_HIDDEN: AtomicBool = AtomicBool::new(false);

pub fn was_hidden() -> bool {
    WAS_HIDDEN.load(Ordering::Relaxed)
}

#[tauri::command]
pub fn hide_to_tray(window: WebviewWindow) -> bool {
    if window.label() != "main" || (cfg!(windows) && window.get_webview_window(MENU).is_none()) {
        return false;
    }
    // Linux desktops can omit the status area even when registration succeeds.
    #[cfg(target_os = "linux")]
    {
        return window.minimize().is_ok();
    }
    #[cfg(not(target_os = "linux"))]
    {
        let Some(tray) = window.app_handle().tray_by_id(TRAY_ID) else {
            return false;
        };
        #[cfg(not(windows))]
        let _ = tray;
        // Explorer can update a registered icon even when its overflow panel is closed.
        #[cfg(windows)]
        if tray.set_tooltip(Some(TOOLTIP)).is_err() {
            return false;
        }
        WAS_HIDDEN.store(true, Ordering::Relaxed);
        window.hide().is_ok()
    }
}

pub fn restore(app: &AppHandle) -> Option<WebviewWindow> {
    let window = app.get_webview_window("main")?;
    let _ = window.show();
    if window.is_minimized().unwrap_or(false) {
        let _ = window.unminimize();
    }
    let _ = window.set_focus();
    Some(window)
}

pub fn window_event(window: &Window, event: &WindowEvent) {
    match (window.label(), event) {
        (MENU, WindowEvent::Focused(false)) => {
            let _ = window.hide();
        }
        (MENU, WindowEvent::CloseRequested { api, .. }) => {
            api.prevent_close();
            let _ = window.hide();
        }
        ("main", WindowEvent::Destroyed) => {
            if let Some(menu) = window.get_webview_window(MENU) {
                let _ = menu.destroy();
            }
        }
        _ => {}
    }
}

#[tauri::command]
pub fn tray_action(window: WebviewWindow, action: &str) {
    if window.label() != MENU {
        return;
    }
    let _ = window.hide();
    match action {
        "open" => {
            restore(window.app_handle());
        }
        "settings" | "quit" => {
            if let Some(main) = restore(window.app_handle()) {
                let _ = main.emit("tray-action", action);
            }
        }
        _ => {}
    }
}

#[cfg(windows)]
fn show_menu(app: &AppHandle, position: PhysicalPosition<f64>) -> tauri::Result<()> {
    let Some(menu) = app.get_webview_window(MENU) else {
        return Ok(());
    };
    let Some(monitor) = app.monitor_from_point(position.x, position.y)? else {
        return Ok(());
    };
    let area = monitor.work_area();
    let scale = monitor.scale_factor();
    let width = (MENU_WIDTH * scale).round() as i32;
    let height = (MENU_HEIGHT * scale).round() as i32;
    let left = area.position.x;
    let top = area.position.y;
    let right = left + area.size.width as i32;
    let bottom = top + area.size.height as i32;
    let x = (position.x as i32 - width / 2).clamp(left, (right - width).max(left));
    let y = position.y as i32;
    let y = if y - height >= top { y - height } else { y };
    let y = y.clamp(top, (bottom - height).max(top));
    menu.set_position(PhysicalPosition::new(x, y))?;
    menu.show()?;
    menu.set_focus()
}

#[cfg(windows)]
pub fn setup(app: &App) -> Result<(), Box<dyn std::error::Error>> {
    let icon = app
        .default_window_icon()
        .ok_or("missing application icon")?;
    WebviewWindowBuilder::new(app, MENU, WebviewUrl::App("tray.html".into()))
        .title("墨排托盘菜单")
        .inner_size(MENU_WIDTH, MENU_HEIGHT)
        .visible(false)
        .focused(false)
        .decorations(false)
        .resizable(false)
        .transparent(true)
        .shadow(false)
        .skip_taskbar(true)
        .always_on_top(true)
        .build()?;
    TrayIconBuilder::with_id(TRAY_ID)
        .icon(icon.clone())
        .tooltip(TOOLTIP)
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button,
                position,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                match button {
                    MouseButton::Left => {
                        restore(app);
                    }
                    MouseButton::Right => {
                        if let Err(error) = show_menu(app, position) {
                            eprintln!("Cannot show tray menu: {error}");
                            restore(app);
                        }
                    }
                    _ => {}
                }
            }
        })
        .build(app)?;
    Ok(())
}

#[cfg(not(windows))]
pub fn setup(app: &App) -> Result<(), Box<dyn std::error::Error>> {
    let menu = tauri::menu::MenuBuilder::new(app)
        .text("mopai-open", "打开墨排")
        .text("mopai-settings", "偏好设置…")
        .separator()
        .text("mopai-quit", "退出墨排")
        .build()?;
    TrayIconBuilder::with_id(TRAY_ID)
        .icon(
            app.default_window_icon()
                .ok_or("missing application icon")?
                .clone(),
        )
        .tooltip(TOOLTIP)
        .menu(&menu)
        .on_menu_event(|app, event| {
            let action = match event.id().as_ref() {
                "mopai-open" => {
                    restore(app);
                    return;
                }
                "mopai-settings" => "settings",
                "mopai-quit" => "quit",
                _ => return,
            };
            if let Some(main) = restore(app) {
                let _ = main.emit("tray-action", action);
            }
        })
        .build(app)?;
    Ok(())
}
