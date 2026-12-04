import { useCallback, useEffect, useState } from "react";
import { flushAutosave } from "@/hooks/useAutosave";
import { parseMap, serializeDocument } from "@/lib/domain";
import {
  deleteSavedMap,
  exportCurrentMap,
  listSavedMaps,
  loadSavedMap,
  openMapFromDisk,
  renameSavedMap,
  saveAutosave,
  saveInternalMap,
  saveSession,
} from "@/lib/persistence";
import { useMapStore } from "@/store/map-store";

export type PendingMapAction =
  | { type: "new" }
  | { type: "open-saved"; id: string }
  | { type: "open-disk" };

export function useMapActions() {
  const [mapsOpen, setMapsOpen] = useState(false);
  const [saveDialogMode, setSaveDialogMode] = useState<"save" | "copy" | null>(null);
  const [unsavedAction, setUnsavedAction] = useState<PendingMapAction | null>(null);
  const [pendingAfterSave, setPendingAfterSave] = useState<PendingMapAction | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const fail = useCallback((error: unknown) => {
    const message = error instanceof Error ? error.message : "Something went wrong.";
    useMapStore.getState().setError(message);
  }, []);

  const refreshSavedMaps = useCallback(async () => {
    try {
      const maps = await listSavedMaps();
      useMapStore.getState().setSavedMaps(maps);
    } catch (error) {
      fail(error);
    }
  }, [fail]);

  const executeAction = useCallback(
    async (action: PendingMapAction) => {
      try {
        const state = useMapStore.getState();
        if (action.type === "new") {
          state.newMap();
          await saveAutosave("");
          await saveSession({ activeMapId: null, autosaveEnabled: state.autosaveEnabled });
          setMapsOpen(false);
          return;
        }
        if (action.type === "open-saved") {
          const raw = await loadSavedMap(action.id);
          const doc = parseMap(raw);
          await saveAutosave(serializeDocument(doc));
          await saveSession({ activeMapId: action.id, autosaveEnabled: state.autosaveEnabled });
          useMapStore.getState().replaceDocument(doc, null, action.id);
          setMapsOpen(false);
          return;
        }
        if (action.type === "open-disk") {
          await openMapFromDisk();
          setMapsOpen(false);
        }
      } catch (error) {
        fail(error);
      }
    },
    [fail],
  );

  const guardAndRun = useCallback(
    async (action: PendingMapAction) => {
      const state = useMapStore.getState();
      if (action.type === "open-saved" && action.id === state.activeMapId && state.saveState === "saved") {
        setMapsOpen(false);
        return;
      }

      const hasContent = state.nodes.length > 0 || state.edges.length > 0;

      // If auto-save is active for an existing internal map, flush pending edits smoothly before switching.
      if (state.autosaveEnabled && state.activeMapId !== null && state.filePath === null) {
        if (state.saveState === "dirty") {
          await flushAutosave();
        }
        await executeAction(action);
        return;
      }

      // Ask confirmation if auto-save is off with dirty edits, an external file has dirty edits,
      // or an unnamed scratch map with content has not been saved into the app library yet.
      const needsConfirm =
        state.saveState === "dirty" ||
        (state.activeMapId === null && state.filePath === null && hasContent);

      if (needsConfirm) {
        setUnsavedAction(action);
        return;
      }

      await executeAction(action);
    },
    [executeAction],
  );

  const saveInsideApp = useCallback(
    async (customName: string, createCopy: boolean) => {
      const trimmed = customName.trim();
      if (!trimmed) {
        fail(new Error("Choose a map name."));
        return false;
      }
      try {
        const state = useMapStore.getState();
        const targetId = createCopy || !state.activeMapId ? crypto.randomUUID() : state.activeMapId;
        const doc = { ...state.toDocument(), engagementName: trimmed };
        useMapStore.setState({ engagementName: trimmed, saveState: "saving", error: null });
        const body = serializeDocument(doc);
        await saveAutosave(body);
        await saveInternalMap(targetId, doc);
        await saveSession({ activeMapId: targetId, autosaveEnabled: state.autosaveEnabled });
        const maps = await listSavedMaps();
        useMapStore.setState({
          activeMapId: targetId,
          filePath: null,
          savedMaps: maps,
          saveState: "saved",
          error: null,
        });
        setSaveDialogMode(null);
        const queued = pendingAfterSave;
        setPendingAfterSave(null);
        if (queued) {
          await executeAction(queued);
        }
        return true;
      } catch (error) {
        useMapStore.setState({ saveState: "error" });
        fail(error);
        return false;
      }
    },
    [executeAction, fail, pendingAfterSave],
  );

  const saveCurrent = useCallback(async () => {
    const state = useMapStore.getState();
    if (state.filePath) {
      try {
        await exportCurrentMap(false);
        await refreshSavedMaps();
      } catch (error) {
        fail(error);
      }
      return;
    }
    if (state.activeMapId) {
      await saveInsideApp(state.engagementName.trim() || "Untitled map", false);
      return;
    }
    setSaveDialogMode("save");
  }, [fail, refreshSavedMaps, saveInsideApp]);

  const exportMap = useCallback(
    async (forceDialog: boolean) => {
      try {
        await exportCurrentMap(forceDialog);
        await refreshSavedMaps();
      } catch (error) {
        fail(error);
      }
    },
    [fail, refreshSavedMaps],
  );

  const openMap = useCallback(() => {
    void guardAndRun({ type: "open-disk" });
  }, [guardAndRun]);

  const openSaved = useCallback(
    (id: string) => {
      void guardAndRun({ type: "open-saved", id });
    },
    [guardAndRun],
  );

  const requestNew = useCallback(() => {
    void guardAndRun({ type: "new" });
  }, [guardAndRun]);

  const discardUnsaved = useCallback(() => {
    const action = unsavedAction;
    setUnsavedAction(null);
    setPendingAfterSave(null);
    if (!action) return;
    void executeAction(action);
  }, [executeAction, unsavedAction]);

  const saveAndContinue = useCallback(async () => {
    const action = unsavedAction;
    setUnsavedAction(null);
    if (!action) return;
    const state = useMapStore.getState();
    if (state.filePath) {
      try {
        const saved = await exportCurrentMap(false);
        if (saved) await executeAction(action);
      } catch (error) {
        fail(error);
      }
      return;
    }
    if (state.activeMapId) {
      const ok = await saveInsideApp(state.engagementName.trim() || "Untitled map", false);
      if (ok) await executeAction(action);
      return;
    }
    setPendingAfterSave(action);
    setSaveDialogMode("save");
  }, [executeAction, fail, saveInsideApp, unsavedAction]);

  const renameSaved = useCallback(
    async (id: string, name: string) => {
      try {
        const updated = await renameSavedMap(id, name);
        const state = useMapStore.getState();
        if (state.activeMapId === id) {
          useMapStore.setState({ engagementName: updated.name });
          await saveAutosave(serializeDocument(useMapStore.getState().toDocument()));
        }
        await refreshSavedMaps();
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail, refreshSavedMaps],
  );

  const deleteSaved = useCallback(
    async (id: string) => {
      try {
        await deleteSavedMap(id);
        const state = useMapStore.getState();
        if (state.activeMapId === id) {
          const hasContent = state.nodes.length > 0 || state.edges.length > 0;
          useMapStore.setState({
            activeMapId: null,
            saveState: hasContent ? "dirty" : "saved",
          });
          await saveSession({ activeMapId: null, autosaveEnabled: state.autosaveEnabled });
        }
        await refreshSavedMaps();
      } catch (error) {
        fail(error);
      }
    },
    [fail, refreshSavedMaps],
  );

  const toggleAutosave = useCallback(
    async (enabled?: boolean) => {
      const state = useMapStore.getState();
      const next = enabled ?? !state.autosaveEnabled;
      state.setAutosaveEnabled(next);
      try {
        await saveSession({ activeMapId: state.activeMapId, autosaveEnabled: next });
        if (next && state.saveState === "dirty") {
          await flushAutosave();
        }
      } catch (error) {
        fail(error);
      }
    },
    [fail],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target instanceof HTMLElement ? event.target : null;
      const typing =
        target !== null &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === "s") {
        event.preventDefault();
        void saveCurrent();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && key === "o") {
        event.preventDefault();
        openMap();
        return;
      }
      if (!typing && (event.ctrlKey || event.metaKey) && key === "c") {
        const text = useMapStore.getState().copySelected();
        if (!text) return;
        event.preventDefault();
        void navigator.clipboard.writeText(text).catch(() => undefined);
        return;
      }
      if (typing) return;
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        useMapStore.getState().deleteSelected();
        return;
      }
      if (event.key === "Escape") {
        useMapStore.getState().clearSelection();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openMap, saveCurrent]);

  return {
    mapsOpen,
    setMapsOpen,
    saveDialogMode,
    setSaveDialogMode: (mode: "save" | "copy" | null) => {
      setSaveDialogMode(mode);
      if (mode === null) setPendingAfterSave(null);
    },
    unsavedAction,
    setUnsavedAction,
    shortcutsOpen,
    setShortcutsOpen,
    requestNew,
    openMap,
    openSaved,
    saveCurrent,
    saveInsideApp,
    renameSaved,
    deleteSaved,
    discardUnsaved,
    saveAndContinue,
    toggleAutosave,
    exportMap,
    refreshSavedMaps,
  };
}
