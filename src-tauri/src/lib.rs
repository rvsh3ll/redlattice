use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use base64::Engine;
use serde::Serialize;
use serde_json::Value;
use tauri::Manager;

const MAX_MAP_BYTES: u64 = 20 * 1024 * 1024;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SavedMapMeta {
    id: String,
    name: String,
    updated_at: u64,
    node_count: usize,
}

fn app_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|err| err.to_string())?;
    fs::create_dir_all(&dir).map_err(|err| err.to_string())?;
    Ok(dir)
}

fn autosave_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    Ok(app_dir(app)?.join("current.json"))
}

fn session_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    Ok(app_dir(app)?.join("session.json"))
}

fn maps_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app_dir(app)?.join("maps");
    fs::create_dir_all(&dir).map_err(|err| err.to_string())?;
    Ok(dir)
}

fn valid_map_id(id: &str) -> Result<&str, String> {
    if id.is_empty()
        || id.len() > 64
        || !id
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-' || byte == b'_')
    {
        return Err("Invalid map identifier.".into());
    }
    Ok(id)
}

fn saved_map_path(app: &tauri::AppHandle, id: &str) -> Result<PathBuf, String> {
    let clean = valid_map_id(id)?;
    Ok(maps_dir(app)?.join(format!("{clean}.json")))
}

fn modified_millis(meta: &fs::Metadata) -> u64 {
    meta.modified()
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}

fn extract_meta(id: String, raw: &str, updated_at: u64) -> Result<SavedMapMeta, String> {
    let parsed: Value = serde_json::from_str(raw).map_err(|_| "Could not read saved map.".to_string())?;
    let name = parsed
        .get("engagementName")
        .and_then(|value| value.as_str())
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .unwrap_or("Untitled map")
        .to_string();
    let node_count = parsed
        .get("nodes")
        .and_then(|value| value.as_array())
        .map(|nodes| nodes.len())
        .unwrap_or(0);
    Ok(SavedMapMeta {
        id,
        name,
        updated_at,
        node_count,
    })
}

fn write_atomic(path: &Path, contents: &str) -> Result<(), String> {
    write_atomic_bytes(path, contents.as_bytes())
}

fn write_atomic_bytes(path: &Path, bytes: &[u8]) -> Result<(), String> {
    if bytes.len() as u64 > MAX_MAP_BYTES {
        return Err("That export is too large to save.".into());
    }
    let parent = path
        .parent()
        .filter(|parent| !parent.as_os_str().is_empty())
        .unwrap_or(Path::new("."));
    fs::create_dir_all(parent).map_err(|err| err.to_string())?;
    let tmp = path.with_extension("tmp");
    fs::write(&tmp, bytes).map_err(|err| err.to_string())?;
    fs::rename(&tmp, path).map_err(|err| err.to_string())
}

fn export_path(path: String) -> Result<PathBuf, String> {
    let path = PathBuf::from(path);
    if !path.is_absolute() {
        return Err("Choose a full path.".into());
    }
    match path
        .extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| ext.to_ascii_lowercase())
    {
        Some(ext) if ext == "json" || ext == "png" || ext == "svg" || ext == "pdf" => Ok(path),
        _ => Err("Export a .json, .png, .svg, or .pdf file.".into()),
    }
}

fn json_file(path: String) -> Result<PathBuf, String> {
    let path = PathBuf::from(path);
    if !path.is_absolute() {
        return Err("Choose a full path.".into());
    }
    match path.extension().and_then(|ext| ext.to_str()) {
        Some(ext) if ext.eq_ignore_ascii_case("json") => Ok(path),
        _ => Err("RedLattice maps use a .json extension.".into()),
    }
}

#[tauri::command]
fn load_autosave(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = autosave_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    let meta = fs::metadata(&path).map_err(|err| err.to_string())?;
    if meta.len() > MAX_MAP_BYTES {
        return Err("The autosave is too large to open.".into());
    }
    let text = fs::read_to_string(path).map_err(|err| err.to_string())?;
    if text.trim().is_empty() {
        return Ok(None);
    }
    Ok(Some(text))
}

#[tauri::command]
fn save_autosave(app: tauri::AppHandle, contents: String) -> Result<(), String> {
    let path = autosave_path(&app)?;
    write_atomic(&path, &contents)
}

#[tauri::command]
fn load_session(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = session_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    let text = fs::read_to_string(path).map_err(|err| err.to_string())?;
    if text.trim().is_empty() {
        return Ok(None);
    }
    Ok(Some(text))
}

#[tauri::command]
fn save_session(app: tauri::AppHandle, contents: String) -> Result<(), String> {
    let path = session_path(&app)?;
    write_atomic(&path, &contents)
}

#[tauri::command]
fn list_saved_maps(app: tauri::AppHandle) -> Result<Vec<SavedMapMeta>, String> {
    let dir = maps_dir(&app)?;
    let entries = fs::read_dir(&dir).map_err(|err| err.to_string())?;
    let mut maps = Vec::new();
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let is_json = path
            .extension()
            .and_then(|ext| ext.to_str())
            .map(|ext| ext.eq_ignore_ascii_case("json"))
            .unwrap_or(false);
        if !is_json {
            continue;
        }
        let Some(stem) = path.file_stem().and_then(|s| s.to_str()) else {
            continue;
        };
        if valid_map_id(stem).is_err() {
            continue;
        }
        let Ok(meta) = fs::metadata(&path) else {
            continue;
        };
        if meta.len() > MAX_MAP_BYTES {
            continue;
        }
        let Ok(raw) = fs::read_to_string(&path) else {
            continue;
        };
        if let Ok(item) = extract_meta(stem.to_string(), &raw, modified_millis(&meta)) {
            maps.push(item);
        }
    }
    maps.sort_by(|a, b| b.updated_at.cmp(&a.updated_at).then_with(|| a.name.cmp(&b.name)));
    Ok(maps)
}

#[tauri::command]
fn load_saved_map(app: tauri::AppHandle, id: String) -> Result<String, String> {
    let path = saved_map_path(&app, &id)?;
    if !path.exists() {
        return Err("That saved map no longer exists.".into());
    }
    let meta = fs::metadata(&path).map_err(|err| err.to_string())?;
    if meta.len() > MAX_MAP_BYTES {
        return Err("That saved map is too large to open.".into());
    }
    fs::read_to_string(path).map_err(|err| err.to_string())
}

#[tauri::command]
fn save_internal_map(app: tauri::AppHandle, id: String, contents: String) -> Result<SavedMapMeta, String> {
    let path = saved_map_path(&app, &id)?;
    write_atomic(&path, &contents)?;
    let meta = fs::metadata(&path).map_err(|err| err.to_string())?;
    extract_meta(id, &contents, modified_millis(&meta))
}

#[tauri::command]
fn rename_saved_map(app: tauri::AppHandle, id: String, name: String) -> Result<SavedMapMeta, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("Choose a map name.".into());
    }
    let path = saved_map_path(&app, &id)?;
    if !path.exists() {
        return Err("That saved map no longer exists.".into());
    }
    let raw = fs::read_to_string(&path).map_err(|err| err.to_string())?;
    let mut parsed: Value = serde_json::from_str(&raw).map_err(|_| "Could not read saved map.".to_string())?;
    let Some(obj) = parsed.as_object_mut() else {
        return Err("Could not read saved map.".into());
    };
    obj.insert("engagementName".to_string(), Value::String(trimmed.to_string()));
    let next = serde_json::to_string_pretty(&parsed).map_err(|err| err.to_string())?;
    write_atomic(&path, &next)?;
    let meta = fs::metadata(&path).map_err(|err| err.to_string())?;
    extract_meta(id, &next, modified_millis(&meta))
}

#[tauri::command]
fn delete_saved_map(app: tauri::AppHandle, id: String) -> Result<(), String> {
    let path = saved_map_path(&app, &id)?;
    if path.exists() {
        fs::remove_file(path).map_err(|err| err.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn read_map_file(path: String) -> Result<String, String> {
    let path = json_file(path)?;
    let meta = fs::metadata(&path).map_err(|err| err.to_string())?;
    if !meta.is_file() {
        return Err("Choose a map file.".into());
    }
    if meta.len() > MAX_MAP_BYTES {
        return Err("That map is too large to open.".into());
    }
    fs::read_to_string(path).map_err(|err| err.to_string())
}

#[tauri::command]
fn write_export_file(path: String, contents_base64: String) -> Result<(), String> {
    let path = export_path(path)?;
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(contents_base64.trim())
        .map_err(|_| "Could not read the export.".to_string())?;
    write_atomic_bytes(&path, &bytes)
}

#[tauri::command]
fn write_map_file(path: String, contents: String) -> Result<(), String> {
    let path = json_file(path)?;
    write_atomic(&path, &contents)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            load_autosave,
            save_autosave,
            load_session,
            save_session,
            list_saved_maps,
            load_saved_map,
            save_internal_map,
            rename_saved_map,
            delete_saved_map,
            read_map_file,
            write_map_file,
            write_export_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
