use std::{
    fs::{self, OpenOptions},
    io::Write,
    path::Path,
    time::{SystemTime, UNIX_EPOCH},
};
use tauri::ipc::{InvokeBody, Request};
use tauri_plugin_fs::FsExt;

// Only the OS launch argument, never an arbitrary path supplied by the webview.
#[tauri::command]
pub fn startup_draft(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let Some(path) = std::env::args_os().nth(1).map(std::path::PathBuf::from) else {
        return Ok(None);
    };
    if !path.is_absolute() || !is_draft(&path) || !path.is_file() {
        return Ok(None);
    }
    app.fs_scope()
        .allow_file(&path)
        .map_err(|e| e.to_string())?;
    Ok(path.into_os_string().into_string().ok())
}

fn is_draft(path: &Path) -> bool {
    path.extension()
        .and_then(|x| x.to_str())
        .is_some_and(|x| x.eq_ignore_ascii_case("mopai"))
}

// Limit replacement to authorized .mopai paths.
#[tauri::command]
pub async fn write_draft(app: tauri::AppHandle, request: Request<'_>) -> Result<(), String> {
    let encoded = request
        .headers()
        .get("x-draft-path")
        .and_then(|v| v.to_str().ok())
        .ok_or("Missing path")?;
    let decoded = percent_encoding::percent_decode_str(encoded)
        .decode_utf8()
        .map_err(|e| e.to_string())?;
    let path = Path::new(decoded.as_ref());
    if !path.is_absolute() || !is_draft(path) || !app.fs_scope().is_allowed(path) {
        return Err("Invalid draft path".into());
    }
    let InvokeBody::Raw(data) = request.body() else {
        return Err("Missing draft".into());
    };
    if !data.starts_with(b"PK\x03\x04") || data.len() > 128 * 1024 * 1024 {
        return Err("Invalid draft".into());
    }
    replace(path, data).map_err(|e| e.to_string())
}

pub(crate) fn replace(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    let temp = path.with_file_name(format!(".mopai-{}-{stamp}.tmp", std::process::id()));
    let mut file = OpenOptions::new()
        .create_new(true)
        .write(true)
        .open(&temp)?;
    let result = (|| {
        file.write_all(bytes)?;
        file.sync_all()?;
        drop(file);
        fs::rename(&temp, path)
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn replaces_in_place() {
        let dir = std::env::temp_dir().join(format!("mopai-test-{}", std::process::id()));
        fs::create_dir(&dir).unwrap();
        let path = dir.join("article.mopai");
        replace(&path, b"original").unwrap();
        replace(&path, b"revision").unwrap();
        assert_eq!(fs::read(&path).unwrap(), b"revision");
        fs::remove_file(path).unwrap();
        fs::remove_dir(dir).unwrap();
    }
}
