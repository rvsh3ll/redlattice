# Architecture

RedLattice V2 is a Tauri 2 desktop shell around a React canvas. The shell stores the working map and internal saved map library. The canvas is the product.

## Processes

- The webview runs the React app (Vite in development, static files in a build).
- The Rust process exposes commands for working-copy autosave, session preferences, the internal saved map library (`list_saved_maps`, `load_saved_map`, `save_internal_map`, `rename_saved_map`, `delete_saved_map`), and external disk IO (`read_map_file`, `write_map_file`, `write_export_file`). `src-tauri/build.rs` registers every command so Tauri generates the matching permissions in `src-tauri/capabilities/default.json`.
- Internal saved maps are stored as `<id>.json` files inside `<app_data_dir>/maps/` with strict ASCII identifier validation (`1..=64` chars of `[A-Za-z0-9_-]`) and a 20 MB cap.
- File dialogs come from `tauri-plugin-dialog`. External `.json` read/write commands require an absolute `.json` path under 20 MB.
- All writes (autosave, session, internal maps, and exports) are atomic via a `.tmp` sibling file and rename.

There is no network stack, scanner, SIEM API client, parser, or model client in the app. Paste only classifies short lines into nodes.

Picture export fits the canvas, captures the `.react-flow` surface with `html-to-image`, and writes PNG, SVG, or a PDF page built with `jspdf`. In the desktop app those bytes go through `write_export_file`, which accepts `.json`, `.png`, `.svg`, and `.pdf`. JSON export still uses `write_map_file`.

## Frontend

State lives in one Zustand store (`src/store/map-store.ts`). The canvas is `@xyflow/react` 13 in controlled mode. The store holds nodes, edges, transient `layerFilter`, active internal map metadata, and autosave preference. React Flow reports drags, selection, resizing (`DimensionChange` with `setAttributes`), and new connections as changesets, and the store applies them with `changes.applyTo`.

| Path | Role |
| --- | --- |
| `src/lib/domain.ts` | Map types, templates, SIEM/lab presets, shape defaults, JSON parse and serialize |
| `src/lib/flow.ts` | Conversion between stored nodes/edges and React Flow nodes/edges |
| `src/lib/persistence.ts` | Autosave, session state, internal map library, disk open, and export (with browser `localStorage` fallback) |
| `src/hooks/useAutosave.ts` | Optional debounced, single-flight autosave for working draft and active internal map |
| `src/hooks/useMapActions.ts` | Map lifecycle actions, unsaved-changes guard, and keyboard shortcuts |
| `src/components/MapCanvas.tsx` | Canvas, zoom bar with minimal shapes & purple layer view menus, context menu, imperative link menu |
| `src/components/nodes/` | Host (including SIEM/firewall/sensor/hypervisor profiles), user, credential, note, and resizable shape nodes |
| `src/components/edges/LabeledEdge.tsx` | Orthogonal attack and dashed telemetry links with editable label, ATT&CK tag, and detection indicator |
| `src/components/chrome/` | Top bar, saved maps & confirmation dialogs, link menu, canvas menu, inspector, bottom bar |
| `src/components/ui/` | shadcn-style controls (Radix, Tailwind, `class-variance-authority`) |

Custom node and edge types replace the default React Flow look. Handles sit on all four sides (`pointer-events: none` until hover or active connection). `ConnectionMode.Loose` lets any handle connect to any other handle, so a link does not have a required direction. Connections involving a `siem` or `sensor` host default to `telemetry` links; all others default to `attack`. Rectangle shapes default to `zIndex: -1` so cards and wires stay above grouping zones.

## Save flow

1. An edit (or node resize) sets `saveState` to `dirty`. Selection, transient `layerFilter`, and initial DOM measurement changes do not.
2. When `autosaveEnabled` is on, after a 450 ms debounce the hook serializes the document, writes `current.json`, and—if `activeMapId` is set—writes `<app_data_dir>/maps/<activeMapId>.json` and updates the saved map list.
3. If the map changes during the write, the hook writes again. Writes never overlap.
4. When `autosaveEnabled` is off, changes remain `Unsaved` until saved explicitly via **Save** or `Ctrl+S`. Switching maps, starting a blank map, or opening a disk file prompts for confirmation if there are unsaved changes or an unnamed non-empty draft.
5. On launch the app restores `session.json`, loads the saved maps list, and opens `current.json` (or the active saved map if `current.json` is empty). A browser session uses `localStorage` under `redlattice-v2-*` keys instead.

## What is intentionally absent

Live SIEM queries, Sigma engines, parsing, path finding, scoring, accounts, and sync are out of scope. See [decisions.md](decisions.md).
