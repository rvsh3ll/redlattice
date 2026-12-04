import {
  createNodeData,
  type CredType,
  type HostProfile,
  type NodeData,
  type StoredEdge,
  type StoredNode,
  type TemplateId,
} from "@/lib/domain";

const PROFILE_TEMPLATE: Record<HostProfile, TemplateId> = {
  windows: "windows-host",
  workstation: "workstation",
  dc: "domain-controller",
  linux: "linux-host",
  web: "web-host",
  siem: "siem-splunk",
  firewall: "firewall",
  sensor: "sensor",
  hypervisor: "hypervisor",
  generic: "generic-host",
};

export type Classified =
  | { kind: "host"; profile: HostProfile; ip: string; hostname: string; notes: string }
  | { kind: "user"; username: string; domain: string }
  | { kind: "credential"; account: string; secret: string; credType: CredType }
  | { kind: "note"; title: string; body: string };

export type NodeClip = {
  redlattice: "nodes";
  nodes: StoredNode[];
  edges: StoredEdge[];
};

const IPV4 =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\/(?:3[0-2]|[12]?\d))?$/;

export function classifyPaste(text: string): Classified[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) return [];
  const classified = lines.map(classifyLine);
  if (classified.every((item) => item.kind === "note")) {
    const body = text.trim();
    const first = lines[0] ?? "Note";
    return [{ kind: "note", title: first.slice(0, 60), body }];
  }
  return classified;
}

export function dataFromClassified(item: Classified): NodeData {
  switch (item.kind) {
    case "host": {
      const base = createNodeData(PROFILE_TEMPLATE[item.profile]);
      if (base.kind !== "host") return base;
      return { ...base, hostname: item.hostname, ip: item.ip, notes: item.notes };
    }
    case "user":
      return {
        kind: "user",
        username: item.username,
        domain: item.domain,
        privilege: "standard",
        notes: "",
      };
    case "credential":
      return {
        kind: "credential",
        account: item.account,
        credType: item.credType,
        secret: item.secret,
        notes: "",
      };
    case "note":
      return { kind: "note", title: item.title, body: item.body };
  }
}

export function serializeClip(clip: NodeClip): string {
  return JSON.stringify(clip);
}

export function parseClip(text: string): NodeClip | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const record = parsed as Record<string, unknown>;
  if (record.redlattice !== "nodes" || !Array.isArray(record.nodes)) return null;
  const nodes = record.nodes.filter(isStoredNode);
  if (nodes.length === 0) return null;
  const ids = new Set(nodes.map((node) => node.id));
  const edges = Array.isArray(record.edges) ? record.edges.filter((edge) => isStoredEdge(edge, ids)) : [];
  return { redlattice: "nodes", nodes, edges };
}

function classifyLine(line: string): Classified {
  if (isIpv4(line) || isIpv6(line)) {
    return { kind: "host", profile: "generic", ip: line, hostname: "", notes: "" };
  }
  if (/^https?:\/\/\S+$/i.test(line)) {
    let hostname = line;
    try {
      hostname = new URL(line).hostname;
    } catch {
      hostname = line;
    }
    return { kind: "host", profile: "web", ip: "", hostname, notes: line };
  }
  const domainCred = line.match(/^([A-Za-z0-9][A-Za-z0-9._-]{0,30})\\([^:\s]+):(\S+)$/);
  if (domainCred) {
    return {
      kind: "credential",
      account: `${domainCred[1]}\\${domainCred[2]}`,
      secret: domainCred[3],
      credType: secretType(domainCred[3]),
    };
  }
  const domainUser = line.match(/^([A-Za-z0-9][A-Za-z0-9._-]{0,30})\\([A-Za-z0-9._$-]{1,64})$/);
  if (domainUser) {
    return { kind: "user", username: domainUser[2], domain: domainUser[1] };
  }
  const userPass = line.match(/^([^\s:/]{1,64}):(\S.{0,500})$/);
  if (userPass && !isIpv4(userPass[1])) {
    return {
      kind: "credential",
      account: userPass[1],
      secret: userPass[2],
      credType: secretType(userPass[2]),
    };
  }
  const mailbox = line.match(/^([A-Za-z0-9._-]{1,64})@([A-Za-z0-9.-]+\.[A-Za-z]{2,})$/);
  if (mailbox) {
    return { kind: "user", username: mailbox[1], domain: mailbox[2] };
  }
  if (/^[a-fA-F0-9]{32}$/.test(line)) {
    return { kind: "credential", account: "", secret: line, credType: "ntlm" };
  }
  return { kind: "note", title: line.slice(0, 60), body: line };
}

function secretType(secret: string): CredType {
  if (/^[a-fA-F0-9]{32}$/.test(secret)) return "ntlm";
  return "password";
}

function isIpv4(value: string): boolean {
  return IPV4.test(value);
}

function isIpv6(value: string): boolean {
  if (!value.includes(":") || value.length > 64) return false;
  const body = value.split("%")[0] ?? value;
  return /^[0-9a-fA-F:]+$/.test(body) && body.split(":").length >= 3;
}

function isStoredNode(value: unknown): value is StoredNode {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  const position = record.position as Record<string, unknown> | undefined;
  const validWidth = record.width === undefined || (typeof record.width === "number" && Number.isFinite(record.width));
  const validHeight = record.height === undefined || (typeof record.height === "number" && Number.isFinite(record.height));
  return (
    typeof record.id === "string" &&
    !!position &&
    typeof position.x === "number" &&
    typeof position.y === "number" &&
    validWidth &&
    validHeight &&
    !!record.data &&
    typeof record.data === "object"
  );
}

function isStoredEdge(value: unknown, ids: Set<string>): value is StoredEdge {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.source === "string" &&
    typeof record.target === "string" &&
    ids.has(record.source) &&
    ids.has(record.target) &&
    typeof record.label === "string"
  );
}
