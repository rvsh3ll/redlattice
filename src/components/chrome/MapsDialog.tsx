import { useEffect, useRef, useState } from "react";
import { Check, FolderOpen, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import type { useMapActions } from "@/hooks/useMapActions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useMapStore } from "@/store/map-store";

type Actions = ReturnType<typeof useMapActions>;

function formatModified(timestamp: number): string {
  if (!timestamp) return "Unknown";
  const date = new Date(timestamp);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (sameDay) return `Today, ${time}`;
  const day = date.toLocaleDateString([], { month: "short", day: "numeric" });
  return `${day}, ${time}`;
}

export function MapsDialog({ actions }: { actions: Actions }) {
  const savedMaps = useMapStore((state) => state.savedMaps);
  const activeMapId = useMapStore((state) => state.activeMapId);
  const autosaveEnabled = useMapStore((state) => state.autosaveEnabled);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (actions.mapsOpen) {
      setRenamingId(null);
      setConfirmDeleteId(null);
      void actions.refreshSavedMaps();
    }
  }, [actions.mapsOpen]);

  async function commitRename(id: string) {
    const ok = await actions.renameSaved(id, renameDraft);
    if (ok) setRenamingId(null);
  }

  return (
    <Dialog open={actions.mapsOpen} onOpenChange={actions.setMapsOpen}>
      <DialogContent className="w-[min(520px,calc(100%-2rem))]">
        <DialogHeader>
          <DialogTitle>Saved Maps</DialogTitle>
          <DialogDescription>
            Store multiple engagements locally, switch between maps, or create a new blank map.
          </DialogDescription>
        </DialogHeader>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button variant="subtle" size="sm" onClick={actions.requestNew}>
              <Plus className="h-3.5 w-3.5" />
              New blank map
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => actions.setSaveDialogMode(activeMapId ? "copy" : "save")}
            >
              <Save className="h-3.5 w-3.5" />
              {activeMapId ? "Save copy as…" : "Save current…"}
            </Button>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={autosaveEnabled}
            onClick={() => void actions.toggleAutosave()}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
              autosaveEnabled
                ? "border-[#2fce8a]/50 bg-[#2fce8a]/15 text-[#5ee0a4]"
                : "border-[#2a3140] bg-[#0c0f14] text-[#9aa3b5] hover:text-white",
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", autosaveEnabled ? "bg-[#3dce8e]" : "bg-[#5c6575]")} />
            Auto-save {autosaveEnabled ? "On" : "Off"}
          </button>
        </div>

        <div className="max-h-[340px] space-y-1.5 overflow-y-auto pr-0.5">
          {savedMaps.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#2a3140] bg-[#0c0f14]/60 px-4 py-7 text-center">
              <p className="text-sm text-[#c5cad6]">No saved maps yet</p>
              <p className="mt-1 text-xs text-[#7e8796]">Save the current map inside the app to switch engagements quickly.</p>
            </div>
          ) : (
            savedMaps.map((item) => {
              const isActive = item.id === activeMapId;
              const isRenaming = renamingId === item.id;
              const isConfirmDelete = confirmDeleteId === item.id;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors",
                    isActive
                      ? "border-[#5b93ff]/50 bg-[#5b93ff]/10"
                      : "border-[#222836] bg-[#0c0f14]/80 hover:border-[#343c4c]",
                  )}
                >
                  {isRenaming ? (
                    <form
                      className="flex flex-1 items-center gap-1.5"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void commitRename(item.id);
                      }}
                    >
                      <Input
                        value={renameDraft}
                        autoFocus
                        onChange={(event) => setRenameDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Escape") {
                            event.stopPropagation();
                            setRenamingId(null);
                          }
                        }}
                        className="h-7 text-sm"
                      />
                      <Button type="submit" variant="subtle" size="sm" className="h-7 px-2">
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                      <Button type="button" variant="ghost" size="sm" className="h-7 px-2" onClick={() => setRenamingId(null)}>
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => actions.openSaved(item.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-[#f2f4f8]">{item.name}</span>
                          {isActive && (
                            <span className="shrink-0 rounded bg-[#5b93ff]/20 px-1.5 py-px text-[10px] font-semibold text-[#9cc0ff]">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#7e8796]">
                          <span>{formatModified(item.updatedAt)}</span>
                          <span>•</span>
                          <span className="font-mono">{item.nodeCount} {item.nodeCount === 1 ? "node" : "nodes"}</span>
                        </div>
                      </button>

                      {isConfirmDelete ? (
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 border-[#ff4d4d]/60 bg-[#ff4d4d]/15 px-2 text-xs text-[#ff8d8d] hover:bg-[#ff4d4d]/25"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              void actions.deleteSaved(item.id);
                            }}
                          >
                            Delete
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex shrink-0 items-center gap-1">
                          {!isActive && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => actions.openSaved(item.id)}
                            >
                              <FolderOpen className="h-3.5 w-3.5" />
                              Open
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Rename ${item.name}`}
                            className="h-7 w-7"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              setRenamingId(item.id);
                              setRenameDraft(item.name);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${item.name}`}
                            className="h-7 w-7 text-[#8b93a3] hover:text-[#ff8d8d]"
                            onClick={() => {
                              setRenamingId(null);
                              setConfirmDeleteId(item.id);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function SaveMapDialog({ actions }: { actions: Actions }) {
  const engagementName = useMapStore((state) => state.engagementName);
  const [name, setName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const open = actions.saveDialogMode !== null;
  const isCopy = actions.saveDialogMode === "copy";

  useEffect(() => {
    if (!open) return;
    const base = engagementName.trim() || "Initial Access Map";
    setName(isCopy ? `${base} copy` : base);
    window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 20);
  }, [open, isCopy, engagementName]);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && actions.setSaveDialogMode(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isCopy ? "Save copy as" : "Save map"}</DialogTitle>
          <DialogDescription>
            Choose a name to store this map in your local RedLattice library.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void actions.saveInsideApp(name, isCopy);
          }}
        >
          <Input
            ref={inputRef}
            value={name}
            placeholder="Acme Corp Internal"
            onChange={(event) => setName(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => actions.setSaveDialogMode(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              Save map
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function UnsavedDialog({ actions }: { actions: Actions }) {
  const activeMapId = useMapStore((state) => state.activeMapId);
  const engagementName = useMapStore((state) => state.engagementName);
  const open = actions.unsavedAction !== null;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && actions.setUnsavedAction(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Unsaved changes</DialogTitle>
          <DialogDescription>
            {activeMapId
              ? `"${engagementName.trim() || "Current map"}" has unsaved changes. Save before continuing?`
              : "This map has not been saved to your library yet. Save it before continuing?"}
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => actions.setUnsavedAction(null)}>
            Cancel
          </Button>
          <Button variant="outline" className="text-[#ff8d8d]" onClick={actions.discardUnsaved}>
            Discard
          </Button>
          <Button onClick={() => void actions.saveAndContinue()}>
            Save & continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
