import type { ReactNode } from "react";
import { useReactFlow } from "@xyflow/react";
import { Activity, FileImage, FileJson, FileText, KeyRound, Server, StickyNote, Target, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { useMapActions } from "@/hooks/useMapActions";
import { captureDiagram, type PictureFormat } from "@/lib/diagram-export";
import { saveExportFile } from "@/lib/persistence";
import { suggestedFilename } from "@/lib/utils";
import { useMapStore } from "@/store/map-store";

export function BottomBar({ actions }: { actions: ReturnType<typeof useMapActions> }) {
  const engagementName = useMapStore((state) => state.engagementName);
  const nodes = useMapStore((state) => state.nodes);
  const edges = useMapStore((state) => state.edges);
  const hosts = nodes.filter((node) => node.data.kind === "host").length;
  const users = nodes.filter((node) => node.data.kind === "user").length;
  const credentials = nodes.filter((node) => node.data.kind === "credential").length;
  const notes = nodes.filter((node) => node.data.kind === "note").length;

  const loggedHosts = nodes.filter((node) => node.data.kind === "host" && node.data.telemetry === "logged").length;
  const blindHosts = nodes.filter((node) => node.data.kind === "host" && node.data.telemetry === "blindspot").length;
  const missedEdges = edges.filter((edge) => edge.data?.detection === "missed").length;
  const hasPurpleData =
    nodes.some((node) => node.data.kind === "host" && (node.data.telemetry !== "unset" || node.data.profile === "siem" || node.data.profile === "sensor")) ||
    edges.some((edge) => edge.data?.kind === "telemetry" || (edge.data?.detection && edge.data.detection !== "none"));
  const blindTotal = blindHosts + missedEdges;

  return (
    <footer className="shrink-0 border-t border-[#2a3140] bg-[#0e1116] px-3 py-2">
      <div className="flex items-center gap-3 rounded-xl border border-[#2a3140] bg-[#12161d] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ff3b3b]/15 text-[#ff5c5c]">
            <Target className="h-4 w-4" />
          </span>
          <label className="min-w-0">
            <span className="block text-[10px] font-semibold tracking-[0.14em] text-[#7e8796] uppercase">Engagement</span>
            <input
              value={engagementName}
              aria-label="Engagement name"
              onChange={(event) => useMapStore.getState().setEngagementName(event.target.value)}
              className="w-44 max-w-full bg-transparent text-sm font-medium text-[#f2f4f8] outline-none"
            />
          </label>
        </div>
        <Stat icon={<Server className="h-3.5 w-3.5" />} label="Hosts" value={hosts} />
        <Stat icon={<UserRound className="h-3.5 w-3.5" />} label="Users" value={users} />
        <Stat icon={<KeyRound className="h-3.5 w-3.5" />} label="Credentials" value={credentials} />
        <Stat icon={<StickyNote className="h-3.5 w-3.5" />} label="Notes" value={notes} />
        {hasPurpleData && (
          <Stat
            icon={<Activity className="h-3.5 w-3.5 text-[#38bdf8]" />}
            label={blindTotal > 0 ? "Blind spots" : "Logged"}
            value={blindTotal > 0 ? blindTotal : loggedHosts}
            tone={blindTotal > 0 ? "text-[#ff8d8d]" : "text-[#7dd3fc]"}
          />
        )}
        <ExportMenu actions={actions} />
      </div>
    </footer>
  );
}

function ExportMenu({ actions }: { actions: ReturnType<typeof useMapActions> }) {
  const { fitView, getViewport, setViewport, getNodes } = useReactFlow();

  async function exportPicture(format: PictureFormat) {
    if (getNodes().length === 0) {
      useMapStore.getState().setError("Add a node before exporting a picture.");
      return;
    }
    const viewport = getViewport();
    try {
      await fitView({ padding: 0.2, duration: 0, maxZoom: 1.25 });
      await new Promise((resolve) => window.setTimeout(resolve, 80));
      const file = await captureDiagram(format);
      const base = suggestedFilename(useMapStore.getState().engagementName).replace(/\.json$/, "");
      await saveExportFile(`${base}.${file.extension}`, file.extension, file.bytes, file.mime);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not export the diagram.";
      useMapStore.getState().setError(message);
    } finally {
      await setViewport(viewport, { duration: 0 });
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="ml-auto">
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => void actions.exportMap(true)}>
          <FileJson className="h-3.5 w-3.5" />
          JSON
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void exportPicture("png")}>
          <FileImage className="h-3.5 w-3.5" />
          PNG
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void exportPicture("svg")}>
          <FileImage className="h-3.5 w-3.5" />
          SVG
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void exportPicture("pdf")}>
          <FileText className="h-3.5 w-3.5" />
          PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Stat({
  icon,
  label,
  value,
  tone = "text-[#f2f4f8]",
}: {
  icon: ReactNode;
  label: string;
  value: number;
  tone?: string;
}) {
  return (
    <div className="hidden items-center gap-2 border-l border-[#2a3140] pl-3 sm:flex">
      <span className="text-[#7e8796]">{icon}</span>
      <div>
        <div className="text-[10px] tracking-wide text-[#7e8796] uppercase">{label}</div>
        <div className={`font-mono text-sm leading-none ${tone}`}>{value}</div>
      </div>
    </div>
  );
}
