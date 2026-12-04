import { useEffect } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { BottomBar } from "@/components/chrome/BottomBar";
import { Inspector } from "@/components/chrome/Inspector";
import { MapsDialog, SaveMapDialog, UnsavedDialog } from "@/components/chrome/MapsDialog";
import { TopBar } from "@/components/chrome/TopBar";
import { MapCanvas } from "@/components/MapCanvas";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAutosave } from "@/hooks/useAutosave";
import { useMapActions } from "@/hooks/useMapActions";
import { parseMap } from "@/lib/domain";
import { listSavedMaps, loadAutosave, loadSavedMap, loadSession } from "@/lib/persistence";
import { useMapStore } from "@/store/map-store";

export default function App() {
  return (
    <TooltipProvider>
      <ReactFlowProvider>
        <Shell />
      </ReactFlowProvider>
    </TooltipProvider>
  );
}

function Shell() {
  const ready = useMapStore((state) => state.ready);
  const error = useMapStore((state) => state.error);
  const actions = useMapActions();
  useAutosave();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [session, maps, raw] = await Promise.all([
          loadSession(),
          listSavedMaps(),
          loadAutosave(),
        ]);
        if (cancelled) return;
        const store = useMapStore.getState();
        store.setAutosaveEnabled(session.autosaveEnabled);
        store.setSavedMaps(maps);
        const validActiveId =
          session.activeMapId && maps.some((item) => item.id === session.activeMapId)
            ? session.activeMapId
            : null;

        if (raw && raw.trim()) {
          store.replaceDocument(parseMap(raw), null, validActiveId);
          return;
        }
        if (validActiveId) {
          const savedRaw = await loadSavedMap(validActiveId);
          if (cancelled) return;
          store.replaceDocument(parseMap(savedRaw), null, validActiveId);
          return;
        }
        store.markReady();
      } catch (loadError) {
        if (cancelled) return;
        const message = loadError instanceof Error ? loadError.message : "Could not restore the last map.";
        useMapStore.getState().setError(message);
        useMapStore.getState().markReady();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return <div className="h-screen bg-[#0b0d11]" />;
  }

  return (
    <div className="flex h-screen flex-col bg-[#0b0d11] text-[#e8eaef]">
      <TopBar actions={actions} />
      {error && (
        <div className="flex items-center gap-3 border-b border-[#ff4d4d]/40 bg-[#2a1214] px-3 py-1.5 text-xs text-[#ffb4b4]">
          <span className="min-w-0 flex-1 truncate">{error}</span>
          <button type="button" className="shrink-0 text-[#ffd0d0] underline" onClick={() => useMapStore.getState().setError(null)}>
            Dismiss
          </button>
        </div>
      )}
      <div className="relative min-h-0 flex-1">
        <MapCanvas />
        <Inspector />
      </div>
      <BottomBar actions={actions} />
      <MapsDialog actions={actions} />
      <SaveMapDialog actions={actions} />
      <UnsavedDialog actions={actions} />
      <Dialog open={actions.shortcutsOpen} onOpenChange={actions.setShortcutsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Shortcuts</DialogTitle>
            <DialogDescription>Everything on the map is manual. Nothing here scans a network.</DialogDescription>
          </DialogHeader>
          <ul className="space-y-1.5 text-sm text-[#c5cad6]">
            <Shortcut keys="Right-click" action="Add a node or shape, or change a host" />
            <Shortcut keys="Ctrl V" action="Paste an IP, login, note, or copied nodes" />
            <Shortcut keys="Ctrl C" action="Copy the selection" />
            <Shortcut keys="Drag a dot" action="Link, or drop on empty canvas to create" />
            <Shortcut keys="Double-click" action="Edit a node, shape, or link label" />
            <Shortcut keys="Delete" action="Remove the selection" />
            <Shortcut keys="Ctrl S" action="Save the map" />
            <Shortcut keys="Ctrl O" action="Open a JSON map file" />
            <Shortcut keys="Scroll" action="Zoom" />
            <Shortcut keys="Esc" action="Clear the selection" />
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Shortcut({ keys, action }: { keys: string; action: string }) {
  return (
    <li className="flex items-baseline justify-between gap-4">
      <span className="font-mono text-[11px] tracking-wide text-[#f2f4f8] uppercase">{keys}</span>
      <span className="text-right text-[#9aa3b5]">{action}</span>
    </li>
  );
}
