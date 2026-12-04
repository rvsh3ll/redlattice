import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { parseMap, serializeDocument, type MapDocument, type SavedMapMeta } from "@/lib/domain";
import { suggestedFilename } from "@/lib/utils";
import { useMapStore } from "@/store/map-store";

const BROWSER_KEY = "redlattice-v2-current";
const BROWSER_SESSION_KEY = "redlattice-v2-session";
const BROWSER_MAPS_INDEX_KEY = "redlattice-v2-maps-index";
const BROWSER_MAP_PREFIX = "redlattice-v2-map-";

export type SessionState = {
  activeMapId: string | null;
  autosaveEnabled: boolean;
};

export function inTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function loadAutosave(): Promise<string | null> {
  if (inTauri()) {
    return invoke<string | null>("load_autosave");
  }
  return localStorage.getItem(BROWSER_KEY);
}

export async function saveAutosave(contents: string): Promise<void> {
  if (inTauri()) {
    await invoke("save_autosave", { contents });
    return;
  }
  localStorage.setItem(BROWSER_KEY, contents);
}

export async function loadSession(): Promise<SessionState> {
  let raw: string | null;
  if (inTauri()) {
    raw = await invoke<string | null>("load_session");
  } else {
    raw = localStorage.getItem(BROWSER_SESSION_KEY);
  }
  if (!raw) return { activeMapId: null, autosaveEnabled: true };
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      activeMapId: typeof parsed.activeMapId === "string" && parsed.activeMapId.trim() ? parsed.activeMapId.trim() : null,
      autosaveEnabled: typeof parsed.autosaveEnabled === "boolean" ? parsed.autosaveEnabled : true,
    };
  } catch {
    return { activeMapId: null, autosaveEnabled: true };
  }
}

export async function saveSession(session: SessionState): Promise<void> {
  const contents = JSON.stringify(session);
  if (inTauri()) {
    await invoke("save_session", { contents });
    return;
  }
  localStorage.setItem(BROWSER_SESSION_KEY, contents);
}

function readBrowserIndex(): SavedMapMeta[] {
  const raw = localStorage.getItem(BROWSER_MAPS_INDEX_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedMapMeta =>
          !!item &&
          typeof item === "object" &&
          typeof (item as SavedMapMeta).id === "string" &&
          typeof (item as SavedMapMeta).name === "string" &&
          typeof (item as SavedMapMeta).updatedAt === "number",
      )
      .sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

function writeBrowserIndex(items: SavedMapMeta[]) {
  const sorted = [...items].sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
  localStorage.setItem(BROWSER_MAPS_INDEX_KEY, JSON.stringify(sorted));
}

export async function listSavedMaps(): Promise<SavedMapMeta[]> {
  if (inTauri()) {
    return invoke<SavedMapMeta[]>("list_saved_maps");
  }
  return readBrowserIndex();
}

export async function loadSavedMap(id: string): Promise<string> {
  if (inTauri()) {
    return invoke<string>("load_saved_map", { id });
  }
  const raw = localStorage.getItem(`${BROWSER_MAP_PREFIX}${id}`);
  if (!raw) throw new Error("That saved map no longer exists.");
  return raw;
}

export async function saveInternalMap(id: string, doc: MapDocument): Promise<SavedMapMeta> {
  const contents = serializeDocument(doc);
  if (inTauri()) {
    return invoke<SavedMapMeta>("save_internal_map", { id, contents });
  }
  const meta: SavedMapMeta = {
    id,
    name: doc.engagementName.trim() || "Untitled map",
    updatedAt: Date.now(),
    nodeCount: doc.nodes.length,
  };
  localStorage.setItem(`${BROWSER_MAP_PREFIX}${id}`, contents);
  const index = readBrowserIndex().filter((item) => item.id !== id);
  index.unshift(meta);
  writeBrowserIndex(index);
  return meta;
}

export async function renameSavedMap(id: string, name: string): Promise<SavedMapMeta> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Choose a map name.");
  if (inTauri()) {
    return invoke<SavedMapMeta>("rename_saved_map", { id, name: trimmed });
  }
  const raw = await loadSavedMap(id);
  const doc = parseMap(raw);
  const nextDoc: MapDocument = { ...doc, engagementName: trimmed };
  return saveInternalMap(id, nextDoc);
}

export async function deleteSavedMap(id: string): Promise<void> {
  if (inTauri()) {
    await invoke("delete_saved_map", { id });
    return;
  }
  localStorage.removeItem(`${BROWSER_MAP_PREFIX}${id}`);
  writeBrowserIndex(readBrowserIndex().filter((item) => item.id !== id));
}

async function writeMapFile(path: string, contents: string): Promise<void> {
  await invoke("write_map_file", { path, contents });
}

async function readMapFile(path: string): Promise<string> {
  return invoke<string>("read_map_file", { path });
}

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadMap(filename: string, contents: string) {
  downloadBlob(filename, new Blob([contents], { type: "application/json" }));
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const size = 0x8000;
  for (let index = 0; index < bytes.length; index += size) {
    binary += String.fromCharCode(...bytes.subarray(index, index + size));
  }
  return btoa(binary);
}

export async function saveExportFile(filename: string, extension: string, bytes: Uint8Array, mime: string): Promise<void> {
  if (!inTauri()) {
    const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    downloadBlob(filename, new Blob([body], { type: mime }));
    return;
  }
  const picked = await save({
    title: "Export RedLattice map",
    defaultPath: filename,
    filters: [{ name: extension.toUpperCase(), extensions: [extension] }],
  });
  if (typeof picked !== "string") return;
  await invoke("write_export_file", { path: picked, contentsBase64: bytesToBase64(bytes) });
}

function pickBrowserFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    let settled = false;
    const finish = (value: string | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (!file) {
        finish(null);
        return;
      }
      settled = true;
      void file.text().then(resolve);
    });
    window.addEventListener(
      "focus",
      () => {
        window.setTimeout(() => finish(null), 400);
      },
      { once: true },
    );
    input.click();
  });
}

function currentBody(): string {
  return serializeDocument(useMapStore.getState().toDocument());
}

export async function exportCurrentMap(forceDialog: boolean): Promise<boolean> {
  const state = useMapStore.getState();
  const doc = state.toDocument();
  const body = serializeDocument(doc);
  await saveAutosave(body);
  if (!inTauri()) {
    downloadMap(suggestedFilename(state.engagementName), body);
    if (state.activeMapId) {
      await saveInternalMap(state.activeMapId, doc);
    }
    useMapStore.setState({ saveState: "saved", error: null });
    return true;
  }

  let path = state.filePath;
  if (!path || forceDialog) {
    const picked = await save({
      title: "Export RedLattice map JSON",
      defaultPath: path ?? suggestedFilename(state.engagementName),
      filters: [{ name: "RedLattice map", extensions: ["json"] }],
    });
    if (typeof picked !== "string") return false;
    path = picked;
  }
  await writeMapFile(path, body);
  if (state.activeMapId) {
    await saveInternalMap(state.activeMapId, doc);
  }
  useMapStore.setState({ filePath: path, saveState: "saved", error: null });
  return true;
}

export async function openMapFromDisk(): Promise<boolean> {
  let raw: string | null;
  let path: string | null = null;
  if (inTauri()) {
    const picked = await open({
      title: "Open RedLattice map",
      multiple: false,
      directory: false,
      filters: [{ name: "RedLattice map", extensions: ["json"] }],
    });
    if (typeof picked !== "string") return false;
    path = picked;
    raw = await readMapFile(picked);
  } else {
    raw = await pickBrowserFile();
    if (!raw) return false;
  }
  const doc: MapDocument = parseMap(raw);
  const body = serializeDocument(doc);
  await saveAutosave(body);
  const currentSession = await loadSession();
  await saveSession({ ...currentSession, activeMapId: null });
  useMapStore.getState().replaceDocument(doc, path, null);
  return true;
}

export function currentMapBody(): string {
  return currentBody();
}
