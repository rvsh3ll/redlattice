export const MAP_VERSION = 1 as const;

export type HostStatus = "untouched" | "foothold" | "compromised";
export type HostOs = "windows" | "linux" | "web" | "unknown";
export type HostRole = "workstation" | "server" | "dc";
export type HostProfile =
  | "windows"
  | "workstation"
  | "dc"
  | "linux"
  | "web"
  | "siem"
  | "firewall"
  | "sensor"
  | "hypervisor"
  | "generic";
export type TelemetryLevel = "unset" | "logged" | "partial" | "blindspot";
export type Privilege = "low" | "standard" | "high" | "admin";
export type CredType = "password" | "ntlm" | "nthash" | "kerberos" | "ssh" | "other";
export type NodeKind = "host" | "user" | "credential" | "note" | "shape";
export type ShapeType = "rectangle" | "diamond" | "cloud";
export type ShapeTone = "slate" | "blue" | "amber" | "red" | "emerald";
export type EdgeKind = "attack" | "telemetry";
export type DetectionStatus = "none" | "detected" | "logged" | "missed";
export type LayerFilter = "all" | "attack" | "telemetry" | "blindspots";

export type TemplateId =
  | "attack-host"
  | "windows-host"
  | "workstation"
  | "linux-host"
  | "domain-controller"
  | "web-host"
  | "generic-host"
  | "siem-splunk"
  | "firewall"
  | "sensor"
  | "hypervisor"
  | "user"
  | "credential"
  | "note"
  | "shape-rectangle"
  | "shape-diamond"
  | "shape-cloud";

export type HostPort = {
  id: string;
  port: string;
  service: string;
  note: string;
};

export type HostData = {
  kind: "host";
  hostname: string;
  ip: string;
  os: HostOs;
  role: HostRole;
  profile: HostProfile;
  status: HostStatus;
  target: boolean;
  attack: boolean;
  telemetry: TelemetryLevel;
  logSources: string[];
  ports: HostPort[];
  findings: string[];
  notes: string;
};

export type UserData = {
  kind: "user";
  username: string;
  domain: string;
  privilege: Privilege;
  notes: string;
};

export type CredentialData = {
  kind: "credential";
  account: string;
  credType: CredType;
  secret: string;
  notes: string;
};

export type NoteData = {
  kind: "note";
  title: string;
  body: string;
};

export type ShapeData = {
  kind: "shape";
  shape: ShapeType;
  label: string;
  notes: string;
  tone: ShapeTone;
};

export type NodeData = HostData | UserData | CredentialData | NoteData | ShapeData;

export type StoredNode = {
  id: string;
  position: { x: number; y: number };
  width?: number;
  height?: number;
  data: NodeData;
};

export type StoredEdge = {
  id: string;
  source: string;
  target: string;
  sourceHandle: string | null;
  targetHandle: string | null;
  label: string;
  kind?: EdgeKind;
  detection?: DetectionStatus;
  technique?: string;
  detectionNote?: string;
};

export type MapDocument = {
  version: typeof MAP_VERSION;
  engagementName: string;
  nodes: StoredNode[];
  edges: StoredEdge[];
};

export type SavedMapMeta = {
  id: string;
  name: string;
  updatedAt: number;
  nodeCount: number;
};

export const STATUS_LABEL: Record<HostStatus, string> = {
  untouched: "Untouched",
  foothold: "Foothold",
  compromised: "Compromised",
};

export const TELEMETRY_LABEL: Record<TelemetryLevel, string> = {
  unset: "Unset",
  logged: "Logged",
  partial: "Partial",
  blindspot: "Blind spot",
};

export const DETECTION_LABEL: Record<DetectionStatus, string> = {
  none: "None",
  detected: "Detected",
  logged: "Logged",
  missed: "Missed",
};

export const PRIVILEGE_LABEL: Record<Privilege, string> = {
  low: "Low",
  standard: "Standard",
  high: "High",
  admin: "Admin",
};

export const CRED_LABEL: Record<CredType, string> = {
  password: "Password",
  ntlm: "NTLM",
  nthash: "NT Hash",
  kerberos: "Kerberos",
  ssh: "SSH Key",
  other: "Other",
};

export const EDGE_PRESETS = [
  "Pivot",
  "Admin Access",
  "Has Credential",
  "Account",
  "SMB",
  "RDP",
  "SSH",
  "WinRM",
  "HTTP",
] as const;

export const TELEMETRY_EDGE_PRESETS = [
  "Sysmon",
  "WinEventLog",
  "Syslog",
  "Splunk HEC",
  "Forwarder",
  "Wazuh Agent",
  "NetFlow",
  "Mirror / TAP",
] as const;

export const LOG_SOURCE_PRESETS = [
  "Sysmon",
  "WinEventLog",
  "PowerShell",
  "Auditd",
  "Firewall",
  "Suricata",
  "Zeek",
  "NetFlow",
] as const;

export const SERVICE_PRESETS: { service: string; port: string }[] = [
  { service: "SMB", port: "445" },
  { service: "RDP", port: "3389" },
  { service: "HTTP", port: "80" },
  { service: "HTTPS", port: "443" },
  { service: "SSH", port: "22" },
  { service: "WinRM", port: "5985" },
  { service: "LDAP", port: "389" },
  { service: "DNS", port: "53" },
  { service: "MSSQL", port: "1433" },
  { service: "FTP", port: "21" },
];

export const PROFILE_LABEL: Record<HostProfile, string> = {
  windows: "Windows",
  workstation: "Workstation",
  dc: "Domain controller",
  linux: "Linux",
  web: "Web",
  siem: "SIEM",
  firewall: "Firewall",
  sensor: "IDS / Sensor",
  hypervisor: "Hypervisor",
  generic: "Host",
};

export const PROFILE_NAME_CHIPS: Partial<Record<HostProfile, string[]>> = {
  siem: ["Splunk", "Wazuh", "Elastic", "Security Onion", "Sentinel", "Graylog"],
  firewall: ["pfSense", "OPNsense", "VyOS", "FortiGate", "Nginx Proxy"],
  sensor: ["Suricata", "Zeek", "Velociraptor", "Sysmon Hub"],
  hypervisor: ["Proxmox", "ESXi", "VMware", "Docker Host"],
};

export const LAB_ZONE_PRESETS: { label: string; tone: ShapeTone }[] = [
  { label: "Attacker / WAN", tone: "red" },
  { label: "DMZ VLAN", tone: "amber" },
  { label: "Corp AD VLAN", tone: "blue" },
  { label: "SOC / SIEM VLAN", tone: "emerald" },
  { label: "Proxmox Lab Host", tone: "slate" },
];

export const SHAPE_LABEL: Record<ShapeType, string> = {
  rectangle: "Rectangle",
  diamond: "Diamond",
  cloud: "Cloud",
};

export const SHAPE_TONE_LABEL: Record<ShapeTone, string> = {
  slate: "Slate",
  blue: "Blue",
  amber: "Amber",
  red: "Red",
  emerald: "Emerald",
};

export const SHAPE_DEFAULTS: Record<ShapeType, { width: number; height: number; minWidth: number; minHeight: number }> = {
  rectangle: { width: 320, height: 200, minWidth: 140, minHeight: 90 },
  diamond: { width: 170, height: 118, minWidth: 120, minHeight: 90 },
  cloud: { width: 200, height: 124, minWidth: 140, minHeight: 90 },
};

export const TEMPLATES: { id: TemplateId; label: string }[] = [
  { id: "attack-host", label: "Attack host" },
  { id: "windows-host", label: "Windows host" },
  { id: "workstation", label: "Workstation" },
  { id: "domain-controller", label: "Domain controller" },
  { id: "linux-host", label: "Linux host" },
  { id: "web-host", label: "Web host" },
  { id: "generic-host", label: "Generic host" },
  { id: "user", label: "User" },
  { id: "credential", label: "Credential" },
  { id: "note", label: "Note" },
];

export const LAB_TEMPLATES: { id: TemplateId; label: string; hint: string; profile: HostProfile }[] = [
  { id: "siem-splunk", label: "SIEM (Splunk)", hint: "Splunk / Wazuh / Elastic", profile: "siem" },
  { id: "firewall", label: "Firewall / Router", hint: "pfSense / OPNsense", profile: "firewall" },
  { id: "sensor", label: "IDS / Sensor", hint: "Zeek / Suricata", profile: "sensor" },
  { id: "hypervisor", label: "Hypervisor / Lab", hint: "Proxmox / ESXi", profile: "hypervisor" },
];

export const SHAPE_TEMPLATES: { id: TemplateId; label: string; hint: string; shape: ShapeType }[] = [
  { id: "shape-rectangle", label: "Rectangle", hint: "Subnet / VLAN", shape: "rectangle" },
  { id: "shape-diamond", label: "Diamond", hint: "Decision / check", shape: "diamond" },
  { id: "shape-cloud", label: "Cloud", hint: "External / WAN", shape: "cloud" },
];

const PROFILE_META: Record<HostProfile, { os: HostOs; role: HostRole }> = {
  windows: { os: "windows", role: "server" },
  workstation: { os: "windows", role: "workstation" },
  dc: { os: "windows", role: "dc" },
  linux: { os: "linux", role: "server" },
  web: { os: "web", role: "server" },
  siem: { os: "linux", role: "server" },
  firewall: { os: "linux", role: "server" },
  sensor: { os: "linux", role: "server" },
  hypervisor: { os: "linux", role: "server" },
  generic: { os: "unknown", role: "server" },
};

export const FINDING_LIMIT = 12;
export const LOG_SOURCE_LIMIT = 12;
export const PORT_LIMIT = 40;

const HOST_STATUS = new Set<HostStatus>(["untouched", "foothold", "compromised"]);
const HOST_OS = new Set<HostOs>(["windows", "linux", "web", "unknown"]);
const HOST_ROLE = new Set<HostRole>(["workstation", "server", "dc"]);
const HOST_PROFILE = new Set<HostProfile>([
  "windows",
  "workstation",
  "dc",
  "linux",
  "web",
  "siem",
  "firewall",
  "sensor",
  "hypervisor",
  "generic",
]);
const TELEMETRY_LEVEL = new Set<TelemetryLevel>(["unset", "logged", "partial", "blindspot"]);
const PRIVILEGE = new Set<Privilege>(["low", "standard", "high", "admin"]);
const CRED_TYPE = new Set<CredType>(["password", "ntlm", "nthash", "kerberos", "ssh", "other"]);
const SHAPE_TYPE = new Set<ShapeType>(["rectangle", "diamond", "cloud"]);
const SHAPE_TONE = new Set<ShapeTone>(["slate", "blue", "amber", "red", "emerald"]);
const EDGE_KIND = new Set<EdgeKind>(["attack", "telemetry"]);
const DETECTION_STATUS = new Set<DetectionStatus>(["none", "detected", "logged", "missed"]);

export function emptyDocument(): MapDocument {
  return {
    version: MAP_VERSION,
    engagementName: "Initial Access Map",
    nodes: [],
    edges: [],
  };
}

export function createNodeData(template: TemplateId): NodeData {
  switch (template) {
    case "attack-host":
      return hostData({ profile: "generic", hostname: "", attack: true });
    case "windows-host":
      return hostData({ profile: "windows", hostname: "" });
    case "workstation":
      return hostData({ profile: "workstation", hostname: "" });
    case "linux-host":
      return hostData({ profile: "linux", hostname: "" });
    case "domain-controller":
      return hostData({ profile: "dc", hostname: "DC", target: true });
    case "web-host":
      return hostData({ profile: "web", hostname: "" });
    case "generic-host":
      return hostData({ profile: "generic", hostname: "" });
    case "siem-splunk":
      return hostData({
        profile: "siem",
        hostname: "Splunk",
        ports: [
          { id: crypto.randomUUID(), port: "8000", service: "HTTPS", note: "Web UI" },
          { id: crypto.randomUUID(), port: "9997", service: "Forwarder", note: "Log ingest" },
        ],
      });
    case "firewall":
      return hostData({ profile: "firewall", hostname: "pfSense" });
    case "sensor":
      return hostData({ profile: "sensor", hostname: "Suricata" });
    case "hypervisor":
      return hostData({ profile: "hypervisor", hostname: "Proxmox" });
    case "user":
      return {
        kind: "user",
        username: "",
        domain: "",
        privilege: "standard",
        notes: "",
      };
    case "credential":
      return {
        kind: "credential",
        account: "",
        credType: "password",
        secret: "",
        notes: "",
      };
    case "note":
      return { kind: "note", title: "", body: "" };
    case "shape-rectangle":
      return { kind: "shape", shape: "rectangle", label: "", notes: "", tone: "slate" };
    case "shape-diamond":
      return { kind: "shape", shape: "diamond", label: "", notes: "", tone: "amber" };
    case "shape-cloud":
      return { kind: "shape", shape: "cloud", label: "", notes: "", tone: "blue" };
  }
}

function hostData(
  partial: {
    profile: HostProfile;
    hostname: string;
    target?: boolean;
    attack?: boolean;
    ports?: HostPort[];
  },
): HostData {
  const meta = PROFILE_META[partial.profile];
  return {
    kind: "host",
    hostname: partial.hostname,
    ip: "",
    os: meta.os,
    role: meta.role,
    profile: partial.profile,
    status: "untouched",
    target: partial.target ?? false,
    attack: partial.attack ?? false,
    telemetry: "unset",
    logSources: [],
    ports: partial.ports ?? [],
    findings: [],
    notes: "",
  };
}

export function isCollectorProfile(profile: HostProfile): boolean {
  return profile === "siem" || profile === "sensor";
}

export function profileFromLegacy(os: HostOs, role: HostRole): HostProfile {
  if (role === "dc") return "dc";
  if (os === "linux") return "linux";
  if (os === "web") return "web";
  if (os === "windows" && role === "workstation") return "workstation";
  if (os === "windows") return "windows";
  return "generic";
}

export function applyHostProfile(data: HostData, profile: HostProfile): HostData {
  const meta = PROFILE_META[profile];
  return { ...data, profile, os: meta.os, role: meta.role };
}

export function hostFallbackName(data: HostData): string {
  if (data.hostname.trim()) return data.hostname.trim();
  if (data.attack) return "Attack host";
  switch (data.profile) {
    case "windows":
      return "Windows host";
    case "workstation":
      return "Workstation";
    case "dc":
      return "Domain controller";
    case "linux":
      return "Linux host";
    case "web":
      return "Web host";
    case "siem":
      return "SIEM";
    case "firewall":
      return "Firewall";
    case "sensor":
      return "Sensor";
    case "hypervisor":
      return "Hypervisor";
    case "generic":
      return "Host";
  }
}

export function nodeLabel(data: NodeData): string {
  switch (data.kind) {
    case "host":
      return hostFallbackName(data);
    case "user":
      return data.username.trim() || "User";
    case "credential":
      return data.account.trim() || "Credential";
    case "note":
      return data.title.trim() || "Note";
    case "shape":
      return data.label.trim() || SHAPE_LABEL[data.shape];
  }
}

export function serializeDocument(doc: MapDocument): string {
  return JSON.stringify(
    {
      version: MAP_VERSION,
      engagementName: doc.engagementName,
      nodes: doc.nodes.map((node) => ({
        id: node.id,
        position: { x: round(node.position.x), y: round(node.position.y) },
        ...(typeof node.width === "number" && Number.isFinite(node.width) ? { width: round(node.width) } : {}),
        ...(typeof node.height === "number" && Number.isFinite(node.height) ? { height: round(node.height) } : {}),
        data: node.data,
      })),
      edges: doc.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle,
        targetHandle: edge.targetHandle,
        label: edge.label,
        ...(edge.kind && edge.kind !== "attack" ? { kind: edge.kind } : {}),
        ...(edge.detection && edge.detection !== "none" ? { detection: edge.detection } : {}),
        ...(edge.technique?.trim() ? { technique: edge.technique.trim() } : {}),
        ...(edge.detectionNote?.trim() ? { detectionNote: edge.detectionNote.trim() } : {}),
      })),
    },
    null,
    2,
  );
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function parseMap(raw: string): MapDocument {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error("That file is not a RedLattice map.");
  }
  const record = parsed as Record<string, unknown>;
  if (record.version !== MAP_VERSION) {
    if (typeof record.version === "number" && record.version > MAP_VERSION) {
      throw new Error("This map was written by a newer RedLattice. Update the app to open it.");
    }
    throw new Error("That file is not a RedLattice V2 map.");
  }

  const nodesIn = Array.isArray(record.nodes) ? record.nodes : null;
  const edgesIn = Array.isArray(record.edges) ? record.edges : null;
  if (!nodesIn || !edgesIn) {
    throw new Error("That map is missing nodes or links.");
  }

  const seen = new Set<string>();
  const nodes: StoredNode[] = [];
  for (const item of nodesIn) {
    const node = coerceNode(item);
    if (!node || seen.has(node.id)) continue;
    seen.add(node.id);
    nodes.push(node);
  }
  keepOneAttackHost(nodes);

  const edges: StoredEdge[] = [];
  const edgeIds = new Set<string>();
  for (const item of edgesIn) {
    const edge = coerceEdge(item, seen);
    if (!edge || edgeIds.has(edge.id)) continue;
    edgeIds.add(edge.id);
    edges.push(edge);
  }

  return {
    version: MAP_VERSION,
    engagementName: asString(record.engagementName).trim() || "Untitled map",
    nodes,
    edges,
  };
}

function coerceNode(item: unknown): StoredNode | null {
  if (!item || typeof item !== "object") return null;
  const record = item as Record<string, unknown>;
  const position = record.position as Record<string, unknown> | undefined;
  const x = position && typeof position.x === "number" ? position.x : null;
  const y = position && typeof position.y === "number" ? position.y : null;
  if (x === null || y === null || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const data = coerceData(record.data);
  if (!data) return null;
  const id = asString(record.id).trim() || crypto.randomUUID();
  const rawWidth = typeof record.width === "number" && Number.isFinite(record.width) && record.width > 20 ? record.width : undefined;
  const rawHeight = typeof record.height === "number" && Number.isFinite(record.height) && record.height > 20 ? record.height : undefined;
  const defaults = data.kind === "shape" ? SHAPE_DEFAULTS[data.shape] : null;
  const width = rawWidth ?? defaults?.width;
  const height = rawHeight ?? defaults?.height;
  return {
    id,
    position: { x, y },
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
    data,
  };
}

function coerceData(value: unknown): NodeData | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  switch (record.kind) {
    case "host": {
      const os = oneOf(record.os, HOST_OS, "unknown");
      const role = oneOf(record.role, HOST_ROLE, "server");
      const profile = oneOf(record.profile, HOST_PROFILE, profileFromLegacy(os, role));
      const meta = PROFILE_META[profile];
      return {
        kind: "host",
        hostname: asString(record.hostname),
        ip: asString(record.ip),
        os: meta.os,
        role: meta.role,
        profile,
        status: oneOf(record.status, HOST_STATUS, "untouched"),
        target: record.target === true,
        attack: record.attack === true,
        telemetry: oneOf(record.telemetry, TELEMETRY_LEVEL, "unset"),
        logSources: asStringList(record.logSources, LOG_SOURCE_LIMIT),
        ports: asPortList(record.ports),
        findings: asStringList(record.findings, FINDING_LIMIT),
        notes: asString(record.notes),
      };
    }
    case "user":
      return {
        kind: "user",
        username: asString(record.username),
        domain: asString(record.domain),
        privilege: oneOf(record.privilege, PRIVILEGE, "standard"),
        notes: asString(record.notes),
      };
    case "credential":
      return {
        kind: "credential",
        account: asString(record.account),
        credType: oneOf(record.credType, CRED_TYPE, "password"),
        secret: asString(record.secret),
        notes: asString(record.notes),
      };
    case "note":
      return {
        kind: "note",
        title: asString(record.title),
        body: asString(record.body),
      };
    case "shape":
      return {
        kind: "shape",
        shape: oneOf(record.shape, SHAPE_TYPE, "rectangle"),
        label: asString(record.label),
        notes: asString(record.notes),
        tone: oneOf(record.tone, SHAPE_TONE, "slate"),
      };
    default:
      return null;
  }
}

function coerceEdge(item: unknown, nodes: Set<string>): StoredEdge | null {
  if (!item || typeof item !== "object") return null;
  const record = item as Record<string, unknown>;
  const source = asString(record.source);
  const target = asString(record.target);
  if (!source || !target || source === target) return null;
  if (!nodes.has(source) || !nodes.has(target)) return null;
  const kind = oneOf(record.kind, EDGE_KIND, "attack");
  const detection = oneOf(record.detection, DETECTION_STATUS, "none");
  const technique = asString(record.technique).trim();
  const detectionNote = asString(record.detectionNote).trim();
  return {
    id: asString(record.id).trim() || crypto.randomUUID(),
    source,
    target,
    sourceHandle: optionalHandle(record.sourceHandle),
    targetHandle: optionalHandle(record.targetHandle),
    label: asString(record.label).trim(),
    ...(kind !== "attack" ? { kind } : {}),
    ...(detection !== "none" ? { detection } : {}),
    ...(technique ? { technique } : {}),
    ...(detectionNote ? { detectionNote } : {}),
  };
}

function optionalHandle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStringList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  const items: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    const trimmed = entry.trim();
    if (!trimmed) continue;
    items.push(trimmed);
    if (items.length >= limit) break;
  }
  return items;
}

function asPortList(value: unknown): HostPort[] {
  if (!Array.isArray(value)) return [];
  const items: HostPort[] = [];
  const seenIds = new Set<string>();
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const port =
      typeof record.port === "number" && Number.isFinite(record.port)
        ? String(Math.trunc(record.port))
        : asString(record.port).trim();
    const service = asString(record.service).trim();
    const note = asString(record.note).trim();
    if (!port && !service && !note) continue;
    let id = asString(record.id).trim() || crypto.randomUUID();
    if (seenIds.has(id)) id = crypto.randomUUID();
    seenIds.add(id);
    items.push({ id, port, service, note });
    if (items.length >= PORT_LIMIT) break;
  }
  return items;
}

function keepOneAttackHost(nodes: StoredNode[]) {
  let found = false;
  for (const node of nodes) {
    if (node.data.kind !== "host" || !node.data.attack) continue;
    if (found) node.data.attack = false;
    else found = true;
  }
}

function oneOf<T extends string>(value: unknown, allowed: Set<T>, fallback: T): T {
  return typeof value === "string" && allowed.has(value as T) ? (value as T) : fallback;
}
