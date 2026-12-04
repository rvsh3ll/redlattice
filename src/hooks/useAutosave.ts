import { useEffect } from "react";
import { serializeDocument, type SavedMapMeta } from "@/lib/domain";
import { saveAutosave, saveInternalMap } from "@/lib/persistence";
import { useMapStore } from "@/store/map-store";

let chain: Promise<void> = Promise.resolve();

function upsertSavedMap(list: SavedMapMeta[], meta: SavedMapMeta): SavedMapMeta[] {
  const next = list.filter((item) => item.id !== meta.id);
  next.unshift(meta);
  return next.sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
}

export function enqueueAutosave(): Promise<void> {
  chain = chain
    .then(async () => {
      const before = useMapStore.getState();
      if (before.saveState === "saved") return;
      const doc = before.toDocument();
      const body = serializeDocument(doc);
      const mapId = before.activeMapId;
      useMapStore.setState({ saveState: "saving" });
      await saveAutosave(body);
      let updatedMeta: SavedMapMeta | null = null;
      if (mapId) {
        updatedMeta = await saveInternalMap(mapId, doc);
      }
      const after = useMapStore.getState();
      if (updatedMeta) {
        useMapStore.setState({ savedMaps: upsertSavedMap(after.savedMaps, updatedMeta) });
      }
      if (serializeDocument(after.toDocument()) === body && after.activeMapId === mapId) {
        useMapStore.setState({ saveState: "saved", error: null });
        return;
      }
      if (after.saveState === "saving") {
        useMapStore.setState({ saveState: "dirty" });
      }
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "Could not save the map.";
      useMapStore.setState({ saveState: "error", error: message });
    });
  return chain;
}

export async function flushAutosave(): Promise<void> {
  await enqueueAutosave();
}

export function useAutosave() {
  const ready = useMapStore((state) => state.ready);
  const saveState = useMapStore((state) => state.saveState);
  const autosaveEnabled = useMapStore((state) => state.autosaveEnabled);
  const activeMapId = useMapStore((state) => state.activeMapId);
  const nodes = useMapStore((state) => state.nodes);
  const edges = useMapStore((state) => state.edges);
  const engagementName = useMapStore((state) => state.engagementName);

  useEffect(() => {
    if (!ready || !autosaveEnabled || saveState !== "dirty") return;
    const handle = window.setTimeout(() => void enqueueAutosave(), 450);
    return () => window.clearTimeout(handle);
  }, [ready, autosaveEnabled, saveState, activeMapId, nodes, edges, engagementName]);
}
