// The portable ZIP contains the same binary as the NSIS installer. Only offer
// in-place upgrades for the executable registered by the per-user installer.
#[tauri::command]
pub fn installed_copy(app: tauri::AppHandle) -> bool {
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
    #[cfg(not(windows))]
    {
        false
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
    return std::process::Command::new("explorer.exe")
        .arg(url)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string());
    #[cfg(not(windows))]
    Err("Windows only".into())
}
