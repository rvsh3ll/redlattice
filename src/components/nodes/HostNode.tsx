import { useState } from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  EyeOff,
  Globe,
  Layers,
  Monitor,
  Plus,
  Radar,
  Server,
  Shield,
  UserPlus,
} from "lucide-react";
import type { NodeProps } from "@xyflow/react";
import {
  PROFILE_LABEL,
  STATUS_LABEL,
  TELEMETRY_LABEL,
  hostFallbackName,
  isCollectorProfile,
  type HostData,
  type HostProfile,
  type TelemetryLevel,
} from "@/lib/domain";
import type { AppNode } from "@/lib/flow";
import { cn } from "@/lib/utils";
import { TuxIcon, WindowsIcon } from "@/components/icons";
import { CardShell } from "@/components/nodes/CardShell";
import { useMapStore } from "@/store/map-store";

const PROFILE_TONE: Record<HostProfile, { border: string; text: string; well: string; icon: string }> = {
  windows: {
    border: "border-[#4c8dff]",
    text: "text-[#8eb4ff]",
    well: "bg-[#1d4ed8]/25 text-[#9ec1ff]",
    icon: "text-[#9ec1ff]",
  },
  workstation: {
    border: "border-[#818cf8]",
    text: "text-[#a5b4fc]",
    well: "bg-[#312e81]/70 text-[#c7d2fe]",
    icon: "text-[#c7d2fe]",
  },
  dc: {
    border: "border-[#f0b429]",
    text: "text-[#f0b429]",
    well: "bg-[#f0b429]/15 text-[#f0b429]",
    icon: "text-[#f0b429]",
  },
  linux: {
    border: "border-[#2fce8a]",
    text: "text-[#5ee0a4]",
    well: "bg-[#064e3b]/50 text-[#5ee0a4]",
    icon: "text-[#5ee0a4]",
  },
  web: {
    border: "border-[#22d3ee]",
    text: "text-[#67e8f9]",
    well: "bg-[#155e75]/50 text-[#67e8f9]",
    icon: "text-[#67e8f9]",
  },
  siem: {
    border: "border-[#38bdf8]",
    text: "text-[#7dd3fc]",
    well: "bg-[#0c4a6e]/55 text-[#7dd3fc]",
    icon: "text-[#7dd3fc]",
  },
  firewall: {
    border: "border-[#fb923c]",
    text: "text-[#fdba74]",
    well: "bg-[#7c2d12]/45 text-[#fdba74]",
    icon: "text-[#fdba74]",
  },
  sensor: {
    border: "border-[#2dd4bf]",
    text: "text-[#5eead4]",
    well: "bg-[#134e4a]/50 text-[#5eead4]",
    icon: "text-[#5eead4]",
  },
  hypervisor: {
    border: "border-[#a78bfa]",
    text: "text-[#c4b5fd]",
    well: "bg-[#4c1d95]/45 text-[#c4b5fd]",
    icon: "text-[#c4b5fd]",
  },
  generic: {
    border: "border-[#5c6778]",
    text: "text-[#9aa3b5]",
    well: "bg-black/40 text-[#c5cad6]",
    icon: "text-[#c5cad6]",
  },
};

const TELEMETRY_PILL: Record<Exclude<TelemetryLevel, "unset">, string> = {
  logged: "border-[#38bdf8]/45 bg-[#38bdf8]/12 text-[#7dd3fc]",
  partial: "border-[#f0b429]/45 bg-[#f0b429]/12 text-[#fcd34d]",
  blindspot: "border-[#ff5c5c]/50 bg-[#ff5c5c]/15 text-[#ff9b9b]",
};

function ProfileGlyph({ profile, className }: { profile: HostProfile; className: string }) {
  if (profile === "linux") return <TuxIcon className={className} />;
  if (profile === "windows" || profile === "dc") return <WindowsIcon className={className} />;
  if (profile === "workstation") return <Monitor className={className} strokeWidth={1.75} />;
  if (profile === "web") return <Globe className={className} strokeWidth={1.75} />;
  if (profile === "siem") return <Activity className={className} strokeWidth={1.75} />;
  if (profile === "firewall") return <Shield className={className} strokeWidth={1.75} />;
  if (profile === "sensor") return <Radar className={className} strokeWidth={1.75} />;
  if (profile === "hypervisor") return <Layers className={className} strokeWidth={1.75} />;
  return <Server className={className} strokeWidth={1.75} />;
}

function borderFor(data: HostData, toneBorder: string): string {
  if (data.attack) return "border-[#ffb020]";
  if (data.status === "compromised") return "border-[#ff4d4d]";
  if (data.status === "foothold") return "border-[#3dce8e]";
  if (data.target) return "border-[#f0b429]";
  return toneBorder;
}

export function HostNode({ id, data, selected }: NodeProps<AppNode>) {
  const [portsExpanded, setPortsExpanded] = useState(false);
  const layerFilter = useMapStore((state) => state.layerFilter);
  const linkedAccounts = useMapStore((state) => {
    let count = 0;
    for (const edge of state.edges) {
      const otherId = edge.source === id ? edge.target : edge.target === id ? edge.source : null;
      if (!otherId) continue;
      if (state.nodes.some((node) => node.id === otherId && node.data.kind === "user")) {
        count += 1;
      }
    }
    return count;
  });

  if (data.kind !== "host") return null;
  const tone = PROFILE_TONE[data.profile];
  const title = hostFallbackName(data);
  const findings = data.findings.slice(0, 3);
  const extraFindings = data.findings.length - findings.length;
  const ports = data.ports;
  const compactPorts = ports.slice(0, 4);
  const hasExtraPorts = ports.length > 4 || ports.some((entry) => entry.note.trim().length > 0);
  const statusText = data.status === "compromised" ? "text-[#ff5c5c]" : data.status === "foothold" ? "text-[#5ee0a4]" : "text-[#9aa3b5]";
  const showTelemetry = data.telemetry !== "unset" || data.logSources.length > 0;
  const isCollector = isCollectorProfile(data.profile);

  const dimmed =
    (layerFilter === "attack" && isCollector) ||
    (layerFilter === "telemetry" && !isCollector && data.telemetry === "unset" && data.logSources.length === 0) ||
    (layerFilter === "blindspots" && (isCollector || data.telemetry === "logged"));

  return (
    <div className={cn("transition-opacity duration-150", dimmed && "opacity-30")}>
      <CardShell
        selected={selected}
        borderClass={cn(borderFor(data, tone.border), data.attack && "shadow-[0_0_0_1px_rgba(255,176,32,0.85),0_0_22px_rgba(255,176,32,0.28)]")}
        widthClass="w-[246px]"
        label={`${data.attack ? "Attack host " : ""}${PROFILE_LABEL[data.profile]} ${title}, ${data.ip || "no address"}, ${STATUS_LABEL[data.status]}`}
      >
        {data.target && (
          <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#f0b429] text-[#1a1406] shadow">
            <Crosshair className="h-3 w-3" strokeWidth={2.4} />
          </span>
        )}
        <div className="flex items-start gap-2.5">
          <div className={cn("relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", data.attack ? "bg-[#ffb020]/20 text-[#ffb020]" : tone.well)}>
            {data.attack ? (
              <Crosshair className="h-5 w-5" strokeWidth={1.75} />
            ) : (
              <ProfileGlyph
                profile={data.profile}
                className={cn(
                  "h-5 w-5",
                  data.profile === "linux" && "h-7 w-7",
                  data.status === "compromised" && (data.profile === "windows" || data.profile === "dc") ? "text-[#ff5c5c]" : tone.icon,
                )}
              />
            )}
            {data.attack && (
              <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded bg-[#141820] ring-1 ring-[#ffb020]">
                <ProfileGlyph profile={data.profile} className="h-2.5 w-2.5 text-[#ffb020]" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className={cn("text-[10px] font-semibold tracking-[0.14em] uppercase", data.attack ? "text-[#ffb020]" : tone.text)}>
                {data.attack ? "Start" : PROFILE_LABEL[data.profile]}
              </span>
              {data.profile === "dc" && (
                <span className="rounded bg-[#f0b429]/15 px-1 py-px text-[9px] font-bold tracking-wider text-[#f0b429]">DC</span>
              )}
              {data.profile === "siem" && (
                <span className="rounded bg-[#38bdf8]/15 px-1 py-px text-[9px] font-bold tracking-wider text-[#7dd3fc]">SIEM</span>
              )}
            </div>
            <div className="truncate text-[13px] font-semibold tracking-tight text-[#f2f4f8]">{title}</div>
            <div className="mt-0.5 truncate font-mono text-[11px] text-[#9aa3b5]">{data.ip.trim() || "no ip"}</div>
            <div className="mt-1 flex items-center gap-2">
              <span className={cn("text-[10px] font-semibold tracking-[0.14em] uppercase", statusText)}>{STATUS_LABEL[data.status]}</span>
              {data.target && <span className="text-[10px] font-semibold tracking-[0.14em] text-[#f0b429] uppercase">Target</span>}
            </div>
          </div>
        </div>

        {showTelemetry && (
          <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-white/10 pt-1.5">
            {data.telemetry !== "unset" && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.12em] uppercase",
                  TELEMETRY_PILL[data.telemetry],
                )}
              >
                {data.telemetry === "blindspot" ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
                {TELEMETRY_LABEL[data.telemetry]}
              </span>
            )}
            {data.logSources.slice(0, 3).map((src) => (
              <span
                key={src}
                className="rounded border border-[#2a3140] bg-[#0b0d11]/80 px-1.5 py-0.5 font-mono text-[9px] text-[#9aa3b5]"
              >
                {src}
              </span>
            ))}
            {data.logSources.length > 3 && (
              <span className="text-[9px] text-[#7e8796]">+{data.logSources.length - 3}</span>
            )}
          </div>
        )}

        {ports.length > 0 && (
          <div className="mt-2 border-t border-white/10 pt-1.5">
            {!portsExpanded ? (
              <div className="flex flex-wrap items-center gap-1">
                {compactPorts.map((entry) => (
                  <span
                    key={entry.id}
                    title={entry.note || undefined}
                    className="inline-flex max-w-full items-center gap-1 rounded border border-[#2a3140] bg-[#0b0d11]/90 px-1.5 py-0.5 font-mono text-[10px] leading-none"
                  >
                    {entry.port && <span className="text-[#8eb4ff]">{entry.port}</span>}
                    {entry.service && <span className="truncate text-[#d5dbe6] uppercase">{entry.service}</span>}
                    {entry.note && <span className="h-1 w-1 shrink-0 rounded-full bg-[#f0b429]" />}
                  </span>
                ))}
                {hasExtraPorts && (
                  <button
                    type="button"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      setPortsExpanded(true);
                    }}
                    className="nodrag inline-flex items-center gap-0.5 rounded border border-[#2a3140] px-1.5 py-0.5 text-[10px] text-[#9aa3b5] hover:bg-white/10 hover:text-white"
                    aria-label="Expand ports"
                  >
                    {ports.length > 4 ? `+${ports.length - 4}` : "Notes"}
                    <ChevronDown className="h-2.5 w-2.5" />
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-semibold tracking-[0.14em] text-[#7e8796] uppercase">Ports ({ports.length})</span>
                  <button
                    type="button"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      setPortsExpanded(false);
                    }}
                    className="nodrag inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] text-[#9aa3b5] hover:bg-white/10 hover:text-white"
                    aria-label="Collapse ports"
                  >
                    Hide
                    <ChevronUp className="h-2.5 w-2.5" />
                  </button>
                </div>
                <ul className="space-y-0.5">
                  {ports.map((entry) => (
                    <li key={entry.id} className="truncate text-[10px] leading-snug text-[#d5dbe6]">
                      <span className="font-mono text-[#8eb4ff]">{entry.port || "—"}</span>
                      {entry.service && <span className="ml-1 font-mono text-[#c5cad6] uppercase">{entry.service}</span>}
                      {entry.note && <span className="ml-1.5 text-[#8b93a3]">— {entry.note}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {findings.length > 0 && (
          <ul className="mt-2 space-y-0.5 border-t border-white/10 pt-1.5">
            {findings.map((finding, index) => (
              <li key={`${finding}-${index}`} className="truncate text-[11px] text-[#d5dbe6]">
                <span className="mr-1.5 text-[#5c6575]">•</span>
                {finding}
              </li>
            ))}
            {extraFindings > 0 && <li className="text-[10px] text-[#7e8796]">+{extraFindings} more</li>}
          </ul>
        )}

        <div className="nodrag mt-2 flex items-center justify-between gap-1.5 border-t border-white/10 pt-1.5">
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              useMapStore.getState().selectOnlyNode(id);
              useMapStore.getState().requestPortFocus();
            }}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[#9aa3b5] hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-3 w-3" />
            Port
          </button>
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              useMapStore.getState().addHostAccount(id);
            }}
            className="inline-flex items-center gap-1 rounded border border-[#5b93ff]/35 bg-[#5b93ff]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#9cc0ff] hover:border-[#5b93ff]/70 hover:bg-[#5b93ff]/20 hover:text-white"
          >
            <UserPlus className="h-3 w-3" />
            Add User{linkedAccounts > 0 ? ` (${linkedAccounts})` : ""}
          </button>
        </div>
      </CardShell>
    </div>
  );
}
