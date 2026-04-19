use tauri_plugin_global_shortcut::ShortcutState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(
      tauri_plugin_global_shortcut::Builder::new()
        .with_handler(|app, shortcut, event| {
          if event.state == ShortcutState::Pressed && shortcut.key == tauri_plugin_global_shortcut::Code::Escape {
            app.exit(0);
          }
        })
        .build(),
    )
    .setup(|app| {
      use tauri_plugin_global_shortcut::GlobalShortcutExt;
      app.global_shortcut().register("Escape").unwrap();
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
