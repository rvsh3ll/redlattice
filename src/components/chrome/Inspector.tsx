import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Eye, EyeOff, Pencil, Plus, Trash2, UserPlus, X } from "lucide-react";
import {
  CRED_LABEL,
  DETECTION_LABEL,
  EDGE_PRESETS,
  FINDING_LIMIT,
  LAB_ZONE_PRESETS,
  LOG_SOURCE_LIMIT,
  LOG_SOURCE_PRESETS,
  PORT_LIMIT,
  PRIVILEGE_LABEL,
  PROFILE_LABEL,
  PROFILE_NAME_CHIPS,
  SERVICE_PRESETS,
  SHAPE_LABEL,
  SHAPE_TONE_LABEL,
  STATUS_LABEL,
  TELEMETRY_EDGE_PRESETS,
  TELEMETRY_LABEL,
  type CredType,
  type DetectionStatus,
  type EdgeKind,
  type HostPort,
  type HostProfile,
  type HostStatus,
  type NodeData,
  type Privilege,
  type ShapeTone,
  type ShapeType,
  type TelemetryLevel,
} from "@/lib/domain";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMapStore } from "@/store/map-store";

const selectClass =
  "h-8 w-full rounded-md border border-[#2a3140] bg-[#0c0f14] px-2 text-sm text-[#e8eaef] outline-none focus:border-[#ff3b3b]/70";

let consumedFocusNonce = 0;
let consumedPortNonce = 0;

export function Inspector() {
  const nodes = useMapStore((state) => state.nodes);
  const edges = useMapStore((state) => state.edges);
  const selectedNodes = nodes.filter((node) => node.selected);
  const selectedEdges = edges.filter((edge) => edge.selected);

  if (selectedNodes.length > 1 || (selectedNodes.length === 0 && selectedEdges.length > 1)) {
    const count = selectedNodes.length || selectedEdges.length;
    const noun = selectedNodes.length > 0 ? "nodes" : "links";
    return (
      <Panel title={`${count} ${noun}`}>
        <p className="text-sm text-[#8b93a3]">Delete removes the whole selection, including links into those nodes.</p>
        <Button variant="outline" className="mt-4 w-full text-[#ff8d8d]" onClick={() => useMapStore.getState().deleteSelected()}>
          <Trash2 className="h-3.5 w-3.5" />
          Delete selection
        </Button>
      </Panel>
    );
  }

  if (selectedNodes.length === 1) {
    return <NodeInspector nodeId={selectedNodes[0].id} />;
  }

  if (selectedEdges.length === 1) {
    return <EdgeInspector edgeId={selectedEdges[0].id} />;
  }

  return null;
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="absolute top-3 right-3 z-30 flex max-h-[calc(100%-1.5rem)] w-[316px] flex-col overflow-hidden rounded-xl border border-[#2a3140] bg-[#12161d]/95 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-[#2a3140] px-3 py-2">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-[#9aa3b5] uppercase">{title}</h2>
        <button
          type="button"
          aria-label="Close editor"
          className="rounded-md p-1 text-[#8b93a3] hover:bg-white/10 hover:text-white"
          onClick={() => useMapStore.getState().clearSelection()}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="space-y-3 overflow-y-auto px-3 py-3">{children}</div>
    </aside>
  );
}

function NodeInspector({ nodeId }: { nodeId: string }) {
  const node = useMapStore((state) => state.nodes.find((item) => item.id === nodeId));
  const focusNonce = useMapStore((state) => state.focusNonce);
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusNonce <= consumedFocusNonce) return;
    consumedFocusNonce = focusNonce;
    firstField.current?.focus();
    firstField.current?.select();
  }, [focusNonce, nodeId]);

  if (!node) return null;
  const data = node.data;
  const update = (patch: Partial<NodeData>) => useMapStore.getState().updateNode(nodeId, patch);

  return (
    <Panel title={titleFor(data)}>
      {data.kind === "host" && <HostFields nodeId={nodeId} data={data} update={update} firstField={firstField} />}
      {data.kind === "user" && <UserFields data={data} update={update} firstField={firstField} />}
      {data.kind === "credential" && <CredentialFields data={data} update={update} firstField={firstField} nodeId={nodeId} />}
      {data.kind === "note" && <NoteFields data={data} update={update} firstField={firstField} />}
      {data.kind === "shape" && <ShapeFields data={data} update={update} firstField={firstField} />}
      <Button variant="outline" className="w-full text-[#ff8d8d]" onClick={() => useMapStore.getState().deleteSelected()}>
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </Button>
    </Panel>
  );
}

function titleFor(data: NodeData): string {
  switch (data.kind) {
    case "host":
      return data.attack ? "Attack host" : PROFILE_LABEL[data.profile];
    case "user":
      return "User";
    case "credential":
      return "Credential";
    case "note":
      return "Note";
    case "shape":
      return SHAPE_LABEL[data.shape];
  }
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <Label>{label}</Label>
      {children}
    </label>
  );
}

function HostFields({
  nodeId,
  data,
  update,
  firstField,
}: {
  nodeId: string;
  data: Extract<NodeData, { kind: "host" }>;
  update: (patch: Partial<NodeData>) => void;
  firstField: RefObject<HTMLInputElement | null>;
}) {
  const [draft, setDraft] = useState("");
  const [logDraft, setLogDraft] = useState("");
  const [portDraft, setPortDraft] = useState("");
  const [serviceDraft, setServiceDraft] = useState("");
  const [portNoteDraft, setPortNoteDraft] = useState("");
  const [editingPortId, setEditingPortId] = useState<string | null>(null);
  const portField = useRef<HTMLInputElement>(null);
  const portFocusNonce = useMapStore((state) => state.portFocusNonce);

  const nodes = useMapStore((state) => state.nodes);
  const edges = useMapStore((state) => state.edges);
  const linkedUsers = edges.flatMap((edge) => {
    const otherId = edge.source === nodeId ? edge.target : edge.target === nodeId ? edge.source : null;
    if (!otherId) return [];
    const target = nodes.find((item) => item.id === otherId && item.data.kind === "user");
    return target && target.data.kind === "user" ? [{ id: target.id, data: target.data }] : [];
  });

  useEffect(() => {
    setEditingPortId(null);
  }, [nodeId]);

  useEffect(() => {
    if (portFocusNonce <= consumedPortNonce) return;
    consumedPortNonce = portFocusNonce;
    portField.current?.focus();
    portField.current?.scrollIntoView({ block: "nearest" });
  }, [portFocusNonce, nodeId]);

  function addFinding() {
    const text = draft.trim();
    if (!text || data.findings.length >= FINDING_LIMIT) return;
    update({ findings: [...data.findings, text] });
    setDraft("");
  }

  function toggleLogSource(tag: string) {
    if (data.logSources.includes(tag)) {
      update({ logSources: data.logSources.filter((item) => item !== tag) });
      return;
    }
    if (data.logSources.length >= LOG_SOURCE_LIMIT) return;
    const nextTelemetry = data.telemetry === "unset" ? "logged" : data.telemetry;
    update({ logSources: [...data.logSources, tag], telemetry: nextTelemetry });
  }

  function addCustomLogSource() {
    const text = logDraft.trim();
    if (!text || data.logSources.includes(text) || data.logSources.length >= LOG_SOURCE_LIMIT) return;
    const nextTelemetry = data.telemetry === "unset" ? "logged" : data.telemetry;
    update({ logSources: [...data.logSources, text], telemetry: nextTelemetry });
    setLogDraft("");
  }

  function addPort() {
    const port = portDraft.trim();
    const service = serviceDraft.trim();
    const note = portNoteDraft.trim();
    if ((!port && !service) || data.ports.length >= PORT_LIMIT) return;
    const entry: HostPort = {
      id: crypto.randomUUID(),
      port,
      service,
      note,
    };
    update({ ports: [...data.ports, entry] });
    setPortDraft("");
    setServiceDraft("");
    setPortNoteDraft("");
    portField.current?.focus();
  }

  function updatePort(id: string, patch: Partial<HostPort>) {
    update({
      ports: data.ports.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
    });
  }

  function removePort(id: string) {
    if (editingPortId === id) setEditingPortId(null);
    update({ ports: data.ports.filter((entry) => entry.id !== id) });
  }

  const nameChips = PROFILE_NAME_CHIPS[data.profile];

  return (
    <>
      <Field label="Hostname">
        <Input
          ref={firstField}
          value={data.hostname}
          placeholder="WS-DC01"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => update({ hostname: event.target.value })}
        />
      </Field>
      {nameChips && (
        <div className="flex flex-wrap gap-1 -mt-1">
          {nameChips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => update({ hostname: chip })}
              className={cn(
                "rounded border px-1.5 py-0.5 text-[10px] font-medium",
                data.hostname === chip
                  ? "border-[#38bdf8] bg-[#38bdf8]/15 text-[#9ee0ff]"
                  : "border-[#2a3140] text-[#9aa3b5] hover:bg-white/5 hover:text-white",
              )}
            >
              {chip}
            </button>
          ))}
        </div>
      )}
      <Field label="IP address">
        <Input
          value={data.ip}
          placeholder="10.10.10.10"
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
          onChange={(event) => update({ ip: event.target.value })}
        />
      </Field>
      <Field label="Type">
        <select
          className={selectClass}
          value={data.profile}
          onChange={(event) => update({ profile: event.target.value as HostProfile })}
        >
          {(Object.keys(PROFILE_LABEL) as HostProfile[]).map((profile) => (
            <option key={profile} value={profile}>
              {PROFILE_LABEL[profile]}
            </option>
          ))}
        </select>
      </Field>
      <div className="space-y-1">
        <Label>Status</Label>
        <div className="grid grid-cols-3 gap-1">
          {(Object.keys(STATUS_LABEL) as HostStatus[]).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => update({ status })}
              className={cn(
                "rounded-md border px-1 py-1.5 text-[10px] font-semibold tracking-wide uppercase",
                data.status === status ? statusClass(status) : "border-[#2a3140] text-[#8b93a3] hover:bg-white/5",
              )}
            >
              {STATUS_LABEL[status]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => update({ target: !data.target })}
          className={cn(
            "rounded-md border px-2 py-1.5 text-xs font-medium",
            data.target
              ? "border-[#f0b429] bg-[#f0b429]/15 text-[#f0b429]"
              : "border-[#2a3140] text-[#9aa3b5] hover:bg-white/5",
          )}
        >
          {data.target ? "Target" : "Mark target"}
        </button>
        <button
          type="button"
          onClick={() => update({ attack: !data.attack })}
          className={cn(
            "rounded-md border px-2 py-1.5 text-xs font-medium",
            data.attack
              ? "border-[#ffb020] bg-[#ffb020]/15 text-[#ffb020]"
              : "border-[#2a3140] text-[#9aa3b5] hover:bg-white/5",
          )}
        >
          {data.attack ? "Attack host" : "Set start"}
        </button>
      </div>

      <div className="space-y-1.5 border-t border-[#2a3140] pt-2.5">
        <Label>Telemetry &amp; SIEM visibility</Label>
        <div className="grid grid-cols-4 gap-1">
          {(Object.keys(TELEMETRY_LABEL) as TelemetryLevel[]).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => update({ telemetry: level })}
              className={cn(
                "rounded-md border px-1 py-1 text-[9px] font-semibold tracking-wide uppercase",
                data.telemetry === level ? telemetryButtonClass(level) : "border-[#2a3140] text-[#8b93a3] hover:bg-white/5",
              )}
            >
              {TELEMETRY_LABEL[level]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1 pt-0.5">
          {LOG_SOURCE_PRESETS.map((tag) => {
            const active = data.logSources.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleLogSource(tag)}
                className={cn(
                  "rounded border px-1.5 py-0.5 font-mono text-[10px]",
                  active
                    ? "border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#9ee0ff]"
                    : "border-[#2a3140] text-[#8b93a3] hover:bg-white/5 hover:text-white",
                )}
              >
                {tag}
              </button>
            );
          })}
        </div>
        <form
          className="flex gap-1"
          onSubmit={(event) => {
            event.preventDefault();
            addCustomLogSource();
          }}
        >
          <Input
            value={logDraft}
            placeholder="Custom source (Splunk UF…)"
            className="h-7 text-xs"
            onChange={(event) => setLogDraft(event.target.value)}
            disabled={data.logSources.length >= LOG_SOURCE_LIMIT}
          />
          <Button
            type="submit"
            variant="subtle"
            size="sm"
            className="h-7 px-2"
            disabled={!logDraft.trim() || data.logSources.length >= LOG_SOURCE_LIMIT}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </form>
        {data.logSources.some((item) => !(LOG_SOURCE_PRESETS as readonly string[]).includes(item)) && (
          <div className="flex flex-wrap gap-1">
            {data.logSources
              .filter((item) => !(LOG_SOURCE_PRESETS as readonly string[]).includes(item))
              .map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded border border-[#38bdf8]/50 bg-[#38bdf8]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#9ee0ff]"
                >
                  {tag}
                  <button type="button" onClick={() => toggleLogSource(tag)} aria-label={`Remove ${tag}`}>
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5 border-t border-[#2a3140] pt-2.5">
        <div className="flex items-center justify-between">
          <Label>Ports &amp; services</Label>
          {data.ports.length > 0 && <span className="font-mono text-[10px] text-[#7e8796]">{data.ports.length}</span>}
        </div>
        <div className="flex flex-wrap gap-1">
          {SERVICE_PRESETS.slice(0, 6).map((preset) => (
            <button
              key={preset.service}
              type="button"
              onClick={() => {
                setServiceDraft(preset.service);
                if (!portDraft.trim()) setPortDraft(preset.port);
              }}
              className="rounded border border-[#2a3140] px-1.5 py-0.5 font-mono text-[10px] text-[#9aa3b5] hover:border-[#4c8dff]/60 hover:bg-white/5 hover:text-white"
            >
              {preset.service}
            </button>
          ))}
        </div>
        <form
          className="space-y-1"
          onSubmit={(event) => {
            event.preventDefault();
            addPort();
          }}
        >
          <div className="flex gap-1">
            <Input
              ref={portField}
              value={portDraft}
              placeholder="445"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              className="w-20 font-mono"
              onChange={(event) => setPortDraft(event.target.value)}
              disabled={data.ports.length >= PORT_LIMIT}
            />
            <Input
              value={serviceDraft}
              placeholder="SMB"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setServiceDraft(event.target.value)}
              disabled={data.ports.length >= PORT_LIMIT}
            />
            <Button
              type="submit"
              variant="subtle"
              size="sm"
              disabled={(!portDraft.trim() && !serviceDraft.trim()) || data.ports.length >= PORT_LIMIT}
            >
              Add
            </Button>
          </div>
          <Input
            value={portNoteDraft}
            placeholder="Optional short note (signing off…)"
            autoComplete="off"
            onChange={(event) => setPortNoteDraft(event.target.value)}
            disabled={data.ports.length >= PORT_LIMIT}
            className="h-7 text-xs"
          />
        </form>
        {data.ports.length > 0 && (
          <ul className="space-y-1 pt-1">
            {data.ports.map((entry) => {
              const isEditing = editingPortId === entry.id;
              if (isEditing) {
                return (
                  <li key={entry.id} className="space-y-1 rounded-md border border-[#3a4356] bg-[#0c0f14] p-1.5">
                    <div className="flex gap-1">
                      <Input
                        value={entry.port}
                        placeholder="Port"
                        inputMode="numeric"
                        autoFocus
                        className="h-7 w-16 font-mono text-xs"
                        onChange={(event) => updatePort(entry.id, { port: event.target.value })}
                      />
                      <Input
                        value={entry.service}
                        placeholder="Service"
                        className="h-7 flex-1 text-xs"
                        onChange={(event) => updatePort(entry.id, { service: event.target.value })}
                      />
                      <Button type="button" variant="subtle" size="sm" className="h-7 px-2 text-xs" onClick={() => setEditingPortId(null)}>
                        Done
                      </Button>
                    </div>
                    <Input
                      value={entry.note}
                      placeholder="Short note"
                      className="h-7 text-xs"
                      onChange={(event) => updatePort(entry.id, { note: event.target.value })}
                    />
                  </li>
                );
              }
              return (
                <li
                  key={entry.id}
                  className="flex items-center gap-1.5 rounded-md border border-[#222836] bg-[#0c0f14]/70 px-2 py-1 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setEditingPortId(entry.id)}
                    className="flex min-w-0 flex-1 items-baseline gap-1.5 text-left hover:text-white"
                  >
                    <span className="shrink-0 font-mono text-[#8eb4ff]">{entry.port || "—"}</span>
                    {entry.service && <span className="shrink-0 font-mono text-[11px] text-[#e8eaef] uppercase">{entry.service}</span>}
                    {entry.note && <span className="min-w-0 flex-1 truncate text-[11px] text-[#8b93a3]">{entry.note}</span>}
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit port ${entry.port || entry.service}`}
                    className="rounded p-0.5 text-[#7e8796] hover:bg-white/10 hover:text-white"
                    onClick={() => setEditingPortId(entry.id)}
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove port ${entry.port || entry.service}`}
                    className="rounded p-0.5 text-[#7e8796] hover:bg-white/10 hover:text-[#ff8d8d]"
                    onClick={() => removePort(entry.id)}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="space-y-1.5 border-t border-[#2a3140] pt-2.5">
        <div className="flex items-center justify-between">
          <Label>Accounts</Label>
          <button
            type="button"
            onClick={() => useMapStore.getState().addHostAccount(nodeId)}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#8eb4ff] hover:bg-white/10 hover:text-white"
          >
            <UserPlus className="h-3 w-3" />
            Add User
          </button>
        </div>
        {linkedUsers.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {linkedUsers.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => useMapStore.getState().selectOnlyNode(user.id)}
                className="inline-flex max-w-full items-center gap-1 rounded-md border border-[#5b93ff]/40 bg-[#5b93ff]/10 px-2 py-0.5 text-xs text-[#c8dcff] hover:bg-[#5b93ff]/20"
              >
                <span className="truncate">{user.data.domain ? `${user.data.domain}\\` : ""}{user.data.username.trim() || "User"}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-[#7e8796]">Add a linked user node for accounts on this host.</p>
        )}
      </div>

      <div className="space-y-1 border-t border-[#2a3140] pt-2.5">
        <Label>Findings on card</Label>
        <form
          className="flex gap-1"
          onSubmit={(event) => {
            event.preventDefault();
            addFinding();
          }}
        >
          <Input
            value={draft}
            placeholder="Spooler, local admin…"
            onChange={(event) => setDraft(event.target.value)}
            disabled={data.findings.length >= FINDING_LIMIT}
          />
          <Button type="submit" variant="subtle" size="sm" disabled={!draft.trim() || data.findings.length >= FINDING_LIMIT}>
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </form>
        {data.findings.length > 0 && (
          <ul className="space-y-1 pt-1">
            {data.findings.map((finding, index) => (
              <li key={`${finding}-${index}`} className="flex items-start gap-1 text-xs text-[#d5dbe6]">
                <span className="min-w-0 flex-1 pt-0.5">{finding}</span>
                <button
                  type="button"
                  aria-label={`Remove ${finding}`}
                  className="rounded p-0.5 text-[#7e8796] hover:bg-white/10 hover:text-white"
                  onClick={() => update({ findings: data.findings.filter((_, item) => item !== index) })}
                >
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Field label="Notes">
        <Textarea
          value={data.notes}
          placeholder="Longer scratch notes stay off the card."
          onChange={(event) => update({ notes: event.target.value })}
        />
      </Field>
    </>
  );
}

function statusClass(status: HostStatus): string {
  if (status === "compromised") return "border-[#ff4d4d] bg-[#ff4d4d]/15 text-[#ff8d8d]";
  if (status === "foothold") return "border-[#2fce8a] bg-[#2fce8a]/15 text-[#5ee0a4]";
  return "border-[#8b93a3] bg-white/10 text-[#e8eaef]";
}

function telemetryButtonClass(level: TelemetryLevel): string {
  if (level === "logged") return "border-[#38bdf8] bg-[#38bdf8]/15 text-[#7dd3fc]";
  if (level === "partial") return "border-[#f0b429] bg-[#f0b429]/15 text-[#fcd34d]";
  if (level === "blindspot") return "border-[#ff4d4d] bg-[#ff4d4d]/15 text-[#ff9b9b]";
  return "border-[#8b93a3] bg-white/10 text-[#e8eaef]";
}

function detectionButtonClass(status: DetectionStatus): string {
  if (status === "detected") return "border-[#2fce8a] bg-[#2fce8a]/15 text-[#5ee0a4]";
  if (status === "logged") return "border-[#f0b429] bg-[#f0b429]/15 text-[#fcd34d]";
  if (status === "missed") return "border-[#ff4d4d] bg-[#ff4d4d]/15 text-[#ff9b9b]";
  return "border-[#8b93a3] bg-white/10 text-[#e8eaef]";
}

function UserFields({
  data,
  update,
  firstField,
}: {
  data: Extract<NodeData, { kind: "user" }>;
  update: (patch: Partial<NodeData>) => void;
  firstField: RefObject<HTMLInputElement | null>;
}) {
  return (
    <>
      <Field label="Username">
        <Input
          ref={firstField}
          value={data.username}
          placeholder="jdoe"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => update({ username: event.target.value })}
        />
      </Field>
      <Field label="Domain">
        <Input
          value={data.domain}
          placeholder="CORP"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => update({ domain: event.target.value })}
        />
      </Field>
      <Field label="Privilege">
        <select
          className={selectClass}
          value={data.privilege}
          onChange={(event) => update({ privilege: event.target.value as Privilege })}
        >
          {(Object.keys(PRIVILEGE_LABEL) as Privilege[]).map((privilege) => (
            <option key={privilege} value={privilege}>
              {PRIVILEGE_LABEL[privilege]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Notes">
        <Textarea value={data.notes} onChange={(event) => update({ notes: event.target.value })} />
      </Field>
    </>
  );
}

function CredentialFields({
  data,
  update,
  firstField,
  nodeId,
}: {
  data: Extract<NodeData, { kind: "credential" }>;
  update: (patch: Partial<NodeData>) => void;
  firstField: RefObject<HTMLInputElement | null>;
  nodeId: string;
}) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => setRevealed(false), [nodeId]);

  return (
    <>
      <Field label="Account">
        <Input
          ref={firstField}
          value={data.account}
          placeholder="svc_backup"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => update({ account: event.target.value })}
        />
      </Field>
      <Field label="Type">
        <select
          className={selectClass}
          value={data.credType}
          onChange={(event) => update({ credType: event.target.value as CredType })}
        >
          {(Object.keys(CRED_LABEL) as CredType[]).map((credType) => (
            <option key={credType} value={credType}>
              {CRED_LABEL[credType]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Secret">
        <div className="relative">
          {revealed ? (
            <Textarea
              value={data.secret}
              spellCheck={false}
              autoComplete="off"
              rows={3}
              className="min-h-16 pr-8 font-mono text-xs"
              onChange={(event) => update({ secret: event.target.value })}
            />
          ) : (
            <Input
              type="password"
              value={data.secret}
              spellCheck={false}
              autoComplete="off"
              className="pr-8 font-mono"
              onChange={(event) => update({ secret: event.target.value })}
            />
          )}
          <button
            type="button"
            aria-label={revealed ? "Hide secret" : "Show secret"}
            className="absolute top-1.5 right-1.5 rounded p-1 text-[#8b93a3] hover:bg-white/10 hover:text-white"
            onClick={() => setRevealed((value) => !value)}
          >
            {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>
        <p className="text-[10px] leading-snug text-[#7e8796]">The card stays masked. The map file stores this in plain text.</p>
      </Field>
      <Field label="Notes">
        <Textarea value={data.notes} onChange={(event) => update({ notes: event.target.value })} />
      </Field>
    </>
  );
}

function NoteFields({
  data,
  update,
  firstField,
}: {
  data: Extract<NodeData, { kind: "note" }>;
  update: (patch: Partial<NodeData>) => void;
  firstField: RefObject<HTMLInputElement | null>;
}) {
  return (
    <>
      <Field label="Title">
        <Input ref={firstField} value={data.title} placeholder="Where to look next" onChange={(event) => update({ title: event.target.value })} />
      </Field>
      <Field label="Body">
        <Textarea value={data.body} onChange={(event) => update({ body: event.target.value })} />
      </Field>
    </>
  );
}

const SHAPE_TONE_SWATCH: Record<ShapeTone, string> = {
  slate: "bg-[#64748b]",
  blue: "bg-[#4c8dff]",
  amber: "bg-[#f0b429]",
  red: "bg-[#ff5a5a]",
  emerald: "bg-[#2fce8a]",
};

function ShapeFields({
  data,
  update,
  firstField,
}: {
  data: Extract<NodeData, { kind: "shape" }>;
  update: (patch: Partial<NodeData>) => void;
  firstField: RefObject<HTMLInputElement | null>;
}) {
  return (
    <>
      <Field label="Label">
        <Input
          ref={firstField}
          value={data.label}
          placeholder={data.shape === "rectangle" ? "10.10.20.0/24 DMZ" : data.shape === "diamond" ? "Detected by SIEM?" : "Internet / Attacker"}
          onChange={(event) => update({ label: event.target.value })}
        />
      </Field>
      {data.shape === "rectangle" && (
        <div className="space-y-1">
          <Label>Home lab zone presets</Label>
          <div className="flex flex-wrap gap-1">
            {LAB_ZONE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => update({ label: preset.label, tone: preset.tone })}
                className={cn(
                  "rounded border px-1.5 py-0.5 text-[10px]",
                  data.label === preset.label
                    ? "border-white/60 bg-white/10 text-white"
                    : "border-[#2a3140] text-[#9aa3b5] hover:bg-white/5 hover:text-white",
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <Field label="Shape">
        <select
          className={selectClass}
          value={data.shape}
          onChange={(event) => update({ shape: event.target.value as ShapeType })}
        >
          {(Object.keys(SHAPE_LABEL) as ShapeType[]).map((shape) => (
            <option key={shape} value={shape}>
              {SHAPE_LABEL[shape]}
            </option>
          ))}
        </select>
      </Field>
      <div className="space-y-1">
        <Label>Tone</Label>
        <div className="grid grid-cols-5 gap-1">
          {(Object.keys(SHAPE_TONE_LABEL) as ShapeTone[]).map((tone) => (
            <button
              key={tone}
              type="button"
              title={SHAPE_TONE_LABEL[tone]}
              aria-label={SHAPE_TONE_LABEL[tone]}
              onClick={() => update({ tone })}
              className={cn(
                "flex h-7 items-center justify-center rounded-md border",
                data.tone === tone ? "border-white bg-white/10" : "border-[#2a3140] hover:bg-white/5",
              )}
            >
              <span className={cn("h-3 w-3 rounded-full", SHAPE_TONE_SWATCH[tone])} />
            </button>
          ))}
        </div>
      </div>
      <Field label="Notes">
        <Textarea value={data.notes} onChange={(event) => update({ notes: event.target.value })} />
      </Field>
    </>
  );
}

function EdgeInspector({ edgeId }: { edgeId: string }) {
  const edge = useMapStore((state) => state.edges.find((item) => item.id === edgeId));
  if (!edge) return null;
  const label = edge.data?.label ?? "";
  const kind: EdgeKind = edge.data?.kind ?? "attack";
  const detection: DetectionStatus = edge.data?.detection ?? "none";
  const technique = edge.data?.technique ?? "";
  const detectionNote = edge.data?.detectionNote ?? "";
  const presets = kind === "telemetry" ? TELEMETRY_EDGE_PRESETS : EDGE_PRESETS;
  const updateEdge = (patch: Partial<NonNullable<typeof edge.data>>) =>
    useMapStore.getState().setEdgeData(edgeId, patch);

  return (
    <Panel title={kind === "telemetry" ? "Telemetry link" : "Link"}>
      <div className="space-y-1">
        <Label>Link type</Label>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => updateEdge({ kind: "attack" })}
            className={cn(
              "rounded-md border px-2 py-1.5 text-[10px] font-semibold tracking-wide uppercase",
              kind === "attack"
                ? "border-[#ff5a5a] bg-[#ff5a5a]/15 text-white"
                : "border-[#2a3140] text-[#8b93a3] hover:bg-white/5",
            )}
          >
            Attack / Access
          </button>
          <button
            type="button"
            onClick={() => updateEdge({ kind: "telemetry", detection: "none" })}
            className={cn(
              "rounded-md border px-2 py-1.5 text-[10px] font-semibold tracking-wide uppercase",
              kind === "telemetry"
                ? "border-[#38bdf8] bg-[#38bdf8]/15 text-[#9ee0ff]"
                : "border-[#2a3140] text-[#8b93a3] hover:bg-white/5",
            )}
          >
            Telemetry / Logs
          </button>
        </div>
      </div>

      <Field label="Label">
        <Input
          value={label}
          placeholder={kind === "telemetry" ? "Sysmon, Splunk HEC…" : "SMB, RDP, Has Cred…"}
          autoFocus
          onChange={(event) => updateEdge({ label: event.target.value })}
        />
      </Field>
      <div className="flex flex-wrap gap-1">
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => updateEdge({ label: preset })}
            className={cn(
              "rounded-full border px-2 py-0.5 text-[10px] font-medium",
              label === preset
                ? kind === "telemetry"
                  ? "border-[#38bdf8] bg-[#38bdf8]/15 text-[#9ee0ff]"
                  : "border-[#ff5a5a] bg-[#ff5a5a]/15 text-white"
                : "border-[#2a3140] text-[#9aa3b5] hover:bg-white/5",
            )}
          >
            {preset}
          </button>
        ))}
      </div>

      {kind === "attack" ? (
        <div className="space-y-2 border-t border-[#2a3140] pt-2.5">
          <div className="space-y-1">
            <Label>Blue detection status</Label>
            <div className="grid grid-cols-4 gap-1">
              {(Object.keys(DETECTION_LABEL) as DetectionStatus[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => updateEdge({ detection: status })}
                  className={cn(
                    "rounded-md border px-1 py-1 text-[9px] font-semibold tracking-wide uppercase",
                    detection === status ? detectionButtonClass(status) : "border-[#2a3140] text-[#8b93a3] hover:bg-white/5",
                  )}
                >
                  {DETECTION_LABEL[status]}
                </button>
              ))}
            </div>
          </div>
          <Field label="ATT&CK Technique">
            <Input
              value={technique}
              placeholder="T1021.002"
              spellCheck={false}
              className="font-mono text-xs"
              onChange={(event) => updateEdge({ technique: event.target.value })}
            />
          </Field>
          <Field label="Detection / SPL / Sigma note">
            <Textarea
              value={detectionNote}
              placeholder='index=sysmon EventCode=10 TargetImage="*lsass.exe"'
              className="font-mono text-xs"
              onChange={(event) => updateEdge({ detectionNote: event.target.value })}
            />
          </Field>
        </div>
      ) : (
        <div className="border-t border-[#2a3140] pt-2.5">
          <Field label="Index / Forwarder note">
            <Textarea
              value={detectionNote}
              placeholder="index=windows source=WinEventLog:Security -> 9997"
              className="font-mono text-xs"
              onChange={(event) => updateEdge({ detectionNote: event.target.value })}
            />
          </Field>
        </div>
      )}

      <Button variant="outline" className="w-full text-[#ff8d8d]" onClick={() => useMapStore.getState().deleteSelected()}>
        <Trash2 className="h-3.5 w-3.5" />
        Delete link
      </Button>
    </Panel>
  );
}
