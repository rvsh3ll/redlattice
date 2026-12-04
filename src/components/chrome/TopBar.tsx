import { Check, CircleHelp, FileJson, FolderKanban, FolderOpen, MoreHorizontal, Plus, Save } from "lucide-react";
import { LatticeMark } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { useMapActions } from "@/hooks/useMapActions";
import { useMapStore, type SaveState } from "@/store/map-store";

const SAVE_LABEL: Record<SaveState, string> = {
  saved: "Saved",
  dirty: "Unsaved",
  saving: "Saving",
  error: "Not saved",
};

const SAVE_DOT: Record<SaveState, string> = {
  saved: "bg-[#3dce8e]",
  dirty: "bg-[#f0b429]",
  saving: "bg-[#8eb4ff]",
  error: "bg-[#ff5c5c]",
};

export function TopBar({ actions }: { actions: ReturnType<typeof useMapActions> }) {
  const saveState = useMapStore((state) => state.saveState);
  const filePath = useMapStore((state) => state.filePath);
  const engagementName = useMapStore((state) => state.engagementName);
  const activeMapId = useMapStore((state) => state.activeMapId);
  const autosaveEnabled = useMapStore((state) => state.autosaveEnabled);
  const savedCount = useMapStore((state) => state.savedMaps.length);
  const fileName = filePath ? filePath.split(/[/\\]/).pop() : null;

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-[#2a3140] bg-[#0e1116] px-3">
      <div className="flex items-center gap-2">
        <LatticeMark className="h-4 w-4 text-[#ff3b3b]" />
        <span className="text-sm font-semibold tracking-tight text-[#f2f4f8]">RedLattice</span>
        <span className="rounded bg-white/10 px-1.5 py-px text-[10px] font-semibold tracking-wide text-[#9aa3b5]">V2</span>
      </div>

      <div className="hidden h-4 w-px bg-[#2a3140] sm:block" />

      <button
        type="button"
        onClick={() => actions.setMapsOpen(true)}
        className="hidden max-w-64 items-center gap-2 rounded-md border border-[#222836] bg-[#12161d] px-2.5 py-1 text-xs text-[#e8eaef] hover:border-[#343c4c] hover:bg-[#171c25] sm:inline-flex"
        title="Open saved maps"
      >
        <FolderKanban className="h-3.5 w-3.5 shrink-0 text-[#8eb4ff]" />
        <span className="truncate font-medium">{engagementName.trim() || "Untitled map"}</span>
        {!activeMapId && <span className="shrink-0 text-[10px] text-[#7e8796]">Draft</span>}
      </button>

      <div className="ml-auto flex items-center gap-2">
        {fileName && (
          <span className="hidden max-w-44 truncate font-mono text-[11px] text-[#7e8796] md:inline" title={filePath ?? undefined}>
            {fileName}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 px-1 text-[11px] text-[#9aa3b5]" aria-live="polite">
          <span className={`h-1.5 w-1.5 rounded-full ${SAVE_DOT[saveState]}`} />
          {SAVE_LABEL[saveState]}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => void actions.saveCurrent()}
        >
          <Save className="h-3.5 w-3.5" />
          Save
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-7 px-2.5 text-xs"
          onClick={() => actions.setMapsOpen(true)}
        >
          <FolderKanban className="h-3.5 w-3.5" />
          Maps{savedCount > 0 ? ` (${savedCount})` : ""}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Map menu">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={actions.requestNew}>
              <Plus className="h-3.5 w-3.5" />
              New blank map
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => actions.setMapsOpen(true)}>
              <FolderKanban className="h-3.5 w-3.5" />
              Saved maps…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void actions.saveCurrent()}>
              <Save className="h-3.5 w-3.5" />
              Save map
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => actions.setSaveDialogMode("copy")}>
              <Save className="h-3.5 w-3.5" />
              Save copy as…
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={actions.openMap}>
              <FolderOpen className="h-3.5 w-3.5" />
              Open JSON file…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void actions.exportMap(true)}>
              <FileJson className="h-3.5 w-3.5" />
              Export JSON…
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void actions.toggleAutosave()}>
              <Check className={`h-3.5 w-3.5 ${autosaveEnabled ? "opacity-100 text-[#3dce8e]" : "opacity-0"}`} />
              Auto-save
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => actions.setShortcutsOpen(true)}>
              <CircleHelp className="h-3.5 w-3.5" />
              Shortcuts
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
