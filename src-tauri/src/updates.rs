use std::env::consts::{ARCH, OS};

#[tauri::command]
pub fn desktop_info() -> (&'static str, &'static str, String) {
    let package = tauri::utils::platform::bundle_type()
        .map(|t| t.to_string())
        .unwrap_or_default();
    (OS, ARCH, package)
}

// Unregistered executables and mounted disk images need a manual install.
#[tauri::command]
pub fn installed_copy(app: tauri::AppHandle) -> bool {
    #[cfg(not(windows))]
    let _ = app;
    #[cfg(windows)]
    {
        let product = &app.package_info().name;
        let path = format!(r"Software\Microsoft\Windows\CurrentVersion\Uninstall\{product}");
        let Ok(key) = windows_registry::CURRENT_USER.open(path) else {
            return false;
        };
        let (Ok(exe), Ok(icon)) = (std::env::current_exe(), key.get_string("DisplayIcon")) else {
            return false;
        };
        let Ok(registered) = std::path::Path::new(icon.trim_matches('"')).canonicalize() else {
            return false;
        };
        exe.canonicalize().is_ok_and(|file| file == registered)
    }
    #[cfg(target_os = "macos")]
    {
        std::env::current_exe().is_ok_and(|exe| {
            !exe.starts_with("/Volumes")
                && !exe
                    .components()
                    .any(|p| p.as_os_str() == "AppTranslocation")
                && exe
                    .parent()
                    .and_then(|p| p.parent())
                    .and_then(|p| p.parent())
                    .is_some_and(|dir| dir.extension().is_some_and(|ext| ext == "app"))
        })
    }
    #[cfg(target_os = "linux")]
    {
        use tauri::utils::{config::BundleType, platform::bundle_type};
        matches!(bundle_type(), Some(BundleType::Deb | BundleType::Rpm))
    }
}

// Never pass arbitrary URLs or commands from the WebView to the system shell.
#[tauri::command]
pub fn open_project_page(page: &str) -> Result<(), String> {
    let suffix = match page {
        "home" => "",
        "issues" => "/issues/new",
        "releases" => "/releases",
        "latest" => "/releases/latest",
        _ => return Err("Unknown project page".into()),
    };
    let url = format!("https://github.com/Ele-Cat/mopai{suffix}");
    #[cfg(windows)]
    let opener = "explorer.exe";
    #[cfg(target_os = "macos")]
    let opener = "/usr/bin/open";
    #[cfg(target_os = "linux")]
    let opener = "xdg-open";
    std::process::Command::new(opener)
        .arg(url)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

// Windows exits in the NSIS installer. Other platforms replace the app in place.
#[tauri::command]
pub fn restart_after_update(window: tauri::WebviewWindow) {
    use tauri::Manager;
    if window.label() == "main" && !cfg!(windows) {
        window.app_handle().request_restart();
    }
}
