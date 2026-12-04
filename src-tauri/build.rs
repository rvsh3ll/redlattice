fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new().app_manifest(
            tauri_build::AppManifest::new().commands(&[
                "load_autosave",
                "save_autosave",
                "load_session",
                "save_session",
                "list_saved_maps",
                "load_saved_map",
                "save_internal_map",
                "rename_saved_map",
                "delete_saved_map",
                "read_map_file",
                "write_map_file",
                "write_export_file",
            ]),
        ),
    )
    .expect("failed to run tauri-build");
}
