use tauri::Manager;

#[tauri::command]
fn exit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[tauri::command]
fn delete_player_profile(app: tauri::AppHandle) -> Result<(), String> {
  let mut roots = Vec::new();
  if let Ok(dir) = app.path().app_data_dir() {
    roots.push(dir);
  }
  if let Ok(dir) = app.path().app_local_data_dir() {
    roots.push(dir);
  }
  if let Ok(dir) = app.path().app_config_dir() {
    roots.push(dir);
  }

  for root in roots {
    let candidates = [
      root.join("player-data.json"),
      root.join(".store").join("player-data.json"),
      root.join("store").join("player-data.json"),
      root.join("tauri-plugin-store").join("player-data.json"),
    ];

    for path in candidates {
      if path.exists() {
        std::fs::remove_file(&path)
          .map_err(|e| format!("failed to delete {}: {e}", path.display()))?;
      }
    }
  }

  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_store::Builder::new().build())
  .invoke_handler(tauri::generate_handler![exit_app, delete_player_profile])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
