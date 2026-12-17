use crate::drafts::replace;
use std::{
    fs,
    path::{Path, PathBuf},
};
use tauri::{
    ipc::{InvokeBody, Request, Response},
    AppHandle, Manager,
};
use tauri_plugin_dialog::DialogExt;

// The webview can only address the index and content hashes in our dedicated folder.
fn root(app: &AppHandle, choose: bool) -> Result<PathBuf, String> {
    let base = app.path().app_local_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&base).map_err(|e| e.to_string())?;
    let config = base.join("materials-location.txt");
    let selected = if choose {
        app.dialog().file().blocking_pick_folder()
    } else {
        None
    };
    let changed = selected.is_some();
    let dir = if let Some(folder) = selected {
        let path = folder.into_path().map_err(|e| e.to_string())?;
        if path.file_name().is_some_and(|n| n == "墨排素材库") {
            path
        } else {
            path.join("墨排素材库")
        }
    } else if config.exists() {
        let path = PathBuf::from(fs::read_to_string(&config).map_err(|e| e.to_string())?);
        if !path.is_absolute() || !path.file_name().is_some_and(|n| n == "墨排素材库") {
            return Err("素材库路径无效".into());
        }
        path
    } else {
        base.join("墨排素材库")
    };
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    if changed {
        replace(&config, dir.to_str().ok_or("无效路径")?.as_bytes()).map_err(|e| e.to_string())?;
    }
    Ok(dir)
}
fn member(dir: &Path, key: &str) -> Result<PathBuf, String> {
    if key != "library.json" && !(key.len() == 64 && key.bytes().all(|b| b.is_ascii_hexdigit())) {
        return Err("无效素材名称".into());
    }
    let path = dir.join(key);
    if path.is_symlink() {
        return Err("无法读取符号链接".into());
    }
    Ok(path)
}
#[tauri::command]
pub async fn library_dir(app: AppHandle, choose: bool) -> Result<PathBuf, String> {
    root(&app, choose)
}
#[tauri::command]
pub async fn library_read(app: AppHandle, key: String) -> Result<Response, String> {
    let path = member(&root(&app, false)?, &key)?;
    if key == "library.json" && !path.try_exists().map_err(|e| e.to_string())? {
        return Ok(Response::new(Vec::<u8>::new()));
    }
    if fs::metadata(&path).map_err(|e| e.to_string())?.len() > 64 * 1024 * 1024 {
        return Err("素材超过 64 MB".into());
    }
    Ok(Response::new(fs::read(path).map_err(|e| e.to_string())?))
}
#[tauri::command]
pub async fn library_write(app: AppHandle, request: Request<'_>) -> Result<(), String> {
    let key = request
        .headers()
        .get("x-material-key")
        .and_then(|v| v.to_str().ok())
        .ok_or("缺少素材名称")?;
    let path = member(&root(&app, false)?, key)?;
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("缺少素材数据".into());
    };
    if bytes.len() > 64 * 1024 * 1024 {
        return Err("素材超过 64 MB".into());
    }
    replace(&path, bytes).map_err(|e| e.to_string())
}
#[tauri::command]
pub async fn library_delete(app: AppHandle, key: String) -> Result<(), String> {
    if key == "library.json" {
        return Err("不能删除素材索引".into());
    }
    let path = member(&root(&app, false)?, &key)?;
    match fs::remove_file(path) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_index_and_hashes() {
        let root = Path::new("test");
        assert!(member(root, "library.json").is_ok());
        assert!(member(root, &"a".repeat(64)).is_ok());
        assert!(member(root, "../example.png").is_err());
    }
}
