import {
  addEdge,
  type Connection,
  type EdgeChangeset,
  type NodeChange,
  type NodeChangeset,
  type XYPosition,
} from "@xyflow/react";
import { create } from "zustand";
import {
  MAP_VERSION,
  SHAPE_DEFAULTS,
  applyHostProfile,
  createNodeData,
  emptyDocument,
  isCollectorProfile,
  type HostProfile,
  type LayerFilter,
  type MapDocument,
  type NodeData,
  type SavedMapMeta,
  type TemplateId,
} from "@/lib/domain";
import { serializeClip, type NodeClip } from "@/lib/paste";
import { toFlowEdge, toFlowNode, type AppEdge, type AppNode, type FlowEdgeData } from "@/lib/flow";

export type SaveState = "saved" | "dirty" | "saving" | "error";

type MapState = {
  ready: boolean;
  engagementName: string;
  nodes: AppNode[];
  edges: AppEdge[];
  filePath: string | null;
  activeMapId: string | null;
  savedMaps: SavedMapMeta[];
  autosaveEnabled: boolean;
  saveState: SaveState;
  error: string | null;
  viewEpoch: number;
  focusNonce: number;
  portFocusNonce: number;
  editingEdgeId: string | null;
  layerFilter: LayerFilter;
  clipboard: NodeClip | null;
  pasteGeneration: number;
  markReady: () => void;
  replaceDocument: (doc: MapDocument, filePath: string | null, activeMapId?: string | null) => void;
  setActiveMapId: (id: string | null) => void;
  setSavedMaps: (maps: SavedMapMeta[]) => void;
  setAutosaveEnabled: (enabled: boolean) => void;
  setSaveState: (saveState: SaveState) => void;
  setEngagementName: (name: string) => void;
  setError: (error: string | null) => void;
  setLayerFilter: (filter: LayerFilter) => void;
  onNodesChange: (changes: NodeChangeset<AppNode>) => void;
  onEdgesChange: (changes: EdgeChangeset<AppEdge>) => void;
  onConnect: (connection: Connection) => void;
  addTemplate: (template: TemplateId, position: XYPosition) => string;
  addHostAccount: (hostId: string) => string | null;
  addNodes: (items: NodeData[], origin: XYPosition) => void;
  copySelected: () => string | null;
  pasteClip: (clip: NodeClip) => void;
  updateNode: (id: string, patch: Partial<NodeData>) => void;
  setEdgeLabel: (id: string, label: string) => void;
  setEdgeData: (id: string, patch: Partial<FlowEdgeData>) => void;
  setEditingEdge: (id: string | null) => void;
  deleteSelected: () => void;
  duplicateNode: (id: string) => void;
  selectOnlyNode: (id: string) => void;
  clearSelection: () => void;
  requestFocus: () => void;
  requestPortFocus: () => void;
  newMap: () => void;
  toDocument: () => MapDocument;
};

function isNodeChangeDirty(change: NodeChange<AppNode>): boolean {
  if (change.type === "select") return false;
  if (change.type === "dimensions") {
    return Boolean(change.setAttributes) || change.resizing === false;
  }
  return true;
}

function nodeChangesAreDirty(changes: NodeChangeset<AppNode>): boolean {
  return changes.toArray().some(isNodeChangeDirty);
}

function edgeChangesAreDirty(changes: EdgeChangeset<AppEdge>): boolean {
  return changes.toArray().some((change) => change.type !== "select");
}

function cloneData(data: NodeData): NodeData {
  if (data.kind === "host") {
    return {
      ...data,
      logSources: [...data.logSources],
      ports: data.ports.map((port) => ({ ...port })),
      findings: [...data.findings],
    };
  }
  return { ...data };
}

function attackPatch(patch: Partial<NodeData>): boolean {
  return "attack" in patch && patch.attack === true;
}

function profilePatch(patch: Partial<NodeData>): HostProfile | null {
  if (!("profile" in patch) || !patch.profile) return null;
  return patch.profile;
}

function nextAccountPosition(host: AppNode, nodes: AppNode[], edges: AppEdge[]): XYPosition {
  const hostWidth = host.measured?.width ?? host.width ?? 236;
  const targetX = Math.round(host.position.x + hostWidth + 60);
  const linkedUsers = edges.filter((edge) => {
    const otherId = edge.source === host.id ? edge.target : edge.target === host.id ? edge.source : null;
    if (!otherId) return false;
    return nodes.some((node) => node.id === otherId && node.data.kind === "user");
  }).length;
  let y = Math.round(host.position.y + linkedUsers * 112);
  while (nodes.some((node) => Math.abs(node.position.x - targetX) < 185 && Math.abs(node.position.y - y) < 92)) {
    y += 112;
  }
  return { x: targetX, y };
}

function shapeProps(data: NodeData, width?: number, height?: number): Partial<AppNode> {
  if (data.kind !== "shape") return {};
  const defaults = SHAPE_DEFAULTS[data.shape];
  return {
    width: width ?? defaults.width,
    height: height ?? defaults.height,
    ...(data.shape === "rectangle" ? { zIndex: -1 } : {}),
  };
}

const blank = emptyDocument();

export const useMapStore = create<MapState>((set, get) => ({
  ready: false,
  engagementName: blank.engagementName,
  nodes: [],
  edges: [],
  filePath: null,
  activeMapId: null,
  savedMaps: [],
  autosaveEnabled: true,
  saveState: "saved",
  error: null,
  viewEpoch: 0,
  focusNonce: 0,
  portFocusNonce: 0,
  editingEdgeId: null,
  layerFilter: "all",
  clipboard: null,
  pasteGeneration: 0,

  markReady: () => set({ ready: true }),

  replaceDocument: (doc, filePath, activeMapId = null) =>
    set((state) => ({
      ready: true,
      engagementName: doc.engagementName,
      nodes: doc.nodes.map(toFlowNode),
      edges: doc.edges.map(toFlowEdge),
      filePath,
      activeMapId,
      saveState: "saved",
      error: null,
      editingEdgeId: null,
      viewEpoch: state.viewEpoch + 1,
    })),

  setActiveMapId: (activeMapId) => set({ activeMapId }),

  setSavedMaps: (savedMaps) => set({ savedMaps }),

  setAutosaveEnabled: (autosaveEnabled) => set({ autosaveEnabled }),

  setSaveState: (saveState) => set({ saveState }),

  setEngagementName: (name) => {
    if (name === get().engagementName) return;
    set({ engagementName: name, saveState: "dirty", error: null });
  },

  setError: (error) => set({ error }),

  setLayerFilter: (layerFilter) => set({ layerFilter }),

  onNodesChange: (changes) =>
    set((state) => {
      const dirty = nodeChangesAreDirty(changes);
      return {
        nodes: changes.applyTo(state.nodes),
        saveState: dirty ? "dirty" : state.saveState,
        error: dirty ? null : state.error,
      };
    }),

  onEdgesChange: (changes) =>
    set((state) => {
      const dirty = edgeChangesAreDirty(changes);
      return {
        edges: changes.applyTo(state.edges),
        saveState: dirty ? "dirty" : state.saveState,
        error: dirty ? null : state.error,
      };
    }),

  onConnect: (connection) => {
    if (!connection.source || !connection.target || connection.source === connection.target) return;
    const id = crypto.randomUUID();
    set((state) => {
      const sourceNode = state.nodes.find((node) => node.id === connection.source);
      const targetNode = state.nodes.find((node) => node.id === connection.target);
      const isTelemetry =
        (sourceNode?.data.kind === "host" && isCollectorProfile(sourceNode.data.profile)) ||
        (targetNode?.data.kind === "host" && isCollectorProfile(targetNode.data.profile));
      return {
        nodes: state.nodes.map((node) => (node.selected ? { ...node, selected: false } : node)),
        edges: addEdge(
          {
            ...connection,
            id,
            type: "labeled",
            selected: true,
            data: {
              label: "",
              kind: isTelemetry ? "telemetry" : "attack",
              detection: "none",
              technique: "",
              detectionNote: "",
            },
          },
          state.edges.map((edge) => (edge.selected ? { ...edge, selected: false } : edge)),
        ),
        saveState: "dirty",
        error: null,
      };
    });
  },

  addTemplate: (template, position) => {
    const data = createNodeData(template);
    const id = crypto.randomUUID();
    const node: AppNode = {
      id,
      type: data.kind,
      position,
      ...shapeProps(data),
      data,
      selected: true,
    };
    set((state) => ({
      nodes: [
        ...state.nodes.map((item) => {
          const selectedCleared = { ...item, selected: false };
          if (data.kind === "host" && data.attack && item.data.kind === "host" && item.data.attack) {
            return { ...selectedCleared, data: { ...item.data, attack: false } };
          }
          return selectedCleared;
        }),
        node,
      ],
      edges: state.edges.map((edge) => ({ ...edge, selected: false })),
      saveState: "dirty",
      error: null,
      editingEdgeId: null,
    }));
    return id;
  },

  addHostAccount: (hostId) => {
    const { nodes, edges } = get();
    const host = nodes.find((item) => item.id === hostId && item.data.kind === "host");
    if (!host) return null;
    const data = createNodeData("user");
    const userId = crypto.randomUUID();
    const position = nextAccountPosition(host, nodes, edges);
    const userNode: AppNode = {
      id: userId,
      type: "user",
      position,
      data,
      selected: true,
    };
    const edge: AppEdge = {
      id: crypto.randomUUID(),
      type: "labeled",
      source: host.id,
      target: userId,
      sourceHandle: "right",
      targetHandle: "left",
      selected: false,
      data: {
        label: "Account",
        kind: "attack",
        detection: "none",
        technique: "",
        detectionNote: "",
      },
    };
    set((state) => ({
      nodes: [...state.nodes.map((item) => (item.selected ? { ...item, selected: false } : item)), userNode],
      edges: [...state.edges.map((item) => (item.selected ? { ...item, selected: false } : item)), edge],
      saveState: "dirty",
      error: null,
      editingEdgeId: null,
      focusNonce: state.focusNonce + 1,
    }));
    return userId;
  },

  addNodes: (items, origin) => {
    if (items.length === 0) return;
    const created: AppNode[] = items.map((data, index) => ({
      id: crypto.randomUUID(),
      type: data.kind,
      position: { x: origin.x, y: origin.y + index * 150 },
      ...shapeProps(data),
      data,
      selected: index === items.length - 1,
    }));
    const attack = created.some((node) => node.data.kind === "host" && node.data.attack);
    set((state) => ({
      nodes: [
        ...state.nodes.map((node) => ({
          ...node,
          selected: false,
          data:
            attack && node.data.kind === "host" && node.data.attack
              ? { ...node.data, attack: false }
              : node.data,
        })),
        ...created,
      ],
      edges: state.edges.map((edge) => ({ ...edge, selected: false })),
      saveState: "dirty",
      error: null,
      editingEdgeId: null,
    }));
  },

  copySelected: () => {
    const { nodes, edges } = get();
    const selected = nodes.filter((node) => node.selected);
    if (selected.length === 0) return null;
    const ids = new Set(selected.map((node) => node.id));
    const clip: NodeClip = {
      redlattice: "nodes",
      nodes: selected.map((node) => ({
        id: node.id,
        position: { x: node.position.x, y: node.position.y },
        ...(typeof node.width === "number" ? { width: node.width } : {}),
        ...(typeof node.height === "number" ? { height: node.height } : {}),
        data: cloneData(node.data as NodeData),
      })),
      edges: edges
        .filter((edge) => ids.has(edge.source) && ids.has(edge.target))
        .map((edge) => ({
          id: edge.id,
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle ?? null,
          targetHandle: edge.targetHandle ?? null,
          label: edge.data?.label ?? "",
          ...(edge.data?.kind && edge.data.kind !== "attack" ? { kind: edge.data.kind } : {}),
          ...(edge.data?.detection && edge.data.detection !== "none" ? { detection: edge.data.detection } : {}),
          ...(edge.data?.technique ? { technique: edge.data.technique } : {}),
          ...(edge.data?.detectionNote ? { detectionNote: edge.data.detectionNote } : {}),
        })),
    };
    set({ clipboard: clip, pasteGeneration: 0 });
    return serializeClip(clip);
  },

  pasteClip: (clip) => {
    if (clip.nodes.length === 0) return;
    const generation = get().pasteGeneration + 1;
    const shiftX = 40 * generation;
    const shiftY = 96 * generation;
    const idMap = new Map<string, string>();
    const copies: AppNode[] = [];
    for (const node of clip.nodes) {
      const data = cloneData(node.data);
      if (
        !data ||
        (data.kind !== "host" &&
          data.kind !== "user" &&
          data.kind !== "credential" &&
          data.kind !== "note" &&
          data.kind !== "shape")
      ) {
        continue;
      }
      const next = data.kind === "host" && data.attack ? { ...data, attack: false } : data;
      const id = crypto.randomUUID();
      idMap.set(node.id, id);
      copies.push({
        id,
        type: next.kind,
        position: { x: node.position.x + shiftX, y: node.position.y + shiftY },
        ...shapeProps(next, node.width, node.height),
        data: next,
        selected: true,
      });
    }
    if (copies.length === 0) return;
    const linked = clip.edges.flatMap((edge) => {
      const source = idMap.get(edge.source);
      const target = idMap.get(edge.target);
      if (!source || !target) return [];
      const created: AppEdge = {
        id: crypto.randomUUID(),
        type: "labeled",
        source,
        target,
        sourceHandle: edge.sourceHandle,
        targetHandle: edge.targetHandle,
        data: {
          label: edge.label,
          kind: edge.kind ?? "attack",
          detection: edge.detection ?? "none",
          technique: edge.technique ?? "",
          detectionNote: edge.detectionNote ?? "",
        },
      };
      return [created];
    });
    set((state) => ({
      nodes: [
        ...state.nodes.map((node) => ({
          ...node,
          selected: false,
          data: node.data,
        })),
        ...copies,
      ],
      edges: [...state.edges.map((edge) => ({ ...edge, selected: false })), ...linked],
      pasteGeneration: generation,
      saveState: "dirty",
      error: null,
      editingEdgeId: null,
    }));
  },

  updateNode: (id, patch) => {
    const markAttack = attackPatch(patch);
    const profile = profilePatch(patch);
    set((state) => ({
      nodes: state.nodes.map((node) => {
        if (markAttack && node.data.kind === "host" && node.id !== id) {
          return { ...node, data: { ...node.data, attack: false } };
        }
        if (node.id !== id) return node;
        let next = { ...node.data, ...patch, kind: node.data.kind } as NodeData;
        if (next.kind === "host" && profile) next = applyHostProfile(next, profile);
        const zIndex = next.kind === "shape" && next.shape === "rectangle" ? -1 : node.data.kind === "shape" ? undefined : node.zIndex;
        return { ...node, zIndex, data: next };
      }),
      saveState: "dirty",
      error: null,
    }));
  },

  setEdgeLabel: (id, label) =>
    set((state) => ({
      edges: state.edges.map((edge) =>
        edge.id === id
          ? {
              ...edge,
              data: {
                label,
                kind: edge.data?.kind ?? "attack",
                detection: edge.data?.detection ?? "none",
                technique: edge.data?.technique ?? "",
                detectionNote: edge.data?.detectionNote ?? "",
              },
            }
          : edge,
      ),
      saveState: "dirty",
      error: null,
    })),

  setEdgeData: (id, patch) =>
    set((state) => ({
      edges: state.edges.map((edge) =>
        edge.id === id
          ? {
              ...edge,
              data: {
                label: edge.data?.label ?? "",
                kind: edge.data?.kind ?? "attack",
                detection: edge.data?.detection ?? "none",
                technique: edge.data?.technique ?? "",
                detectionNote: edge.data?.detectionNote ?? "",
                ...patch,
              },
            }
          : edge,
      ),
      saveState: "dirty",
      error: null,
    })),

  setEditingEdge: (id) => set({ editingEdgeId: id }),

  deleteSelected: () => {
    const { nodes, edges } = get();
    const nodeIds = new Set(nodes.filter((node) => node.selected).map((node) => node.id));
    const edgeIds = new Set(edges.filter((edge) => edge.selected).map((edge) => edge.id));
    if (nodeIds.size === 0 && edgeIds.size === 0) return;
    set({
      nodes: nodes.filter((node) => !nodeIds.has(node.id)),
      edges: edges.filter((edge) => !edgeIds.has(edge.id) && !nodeIds.has(edge.source) && !nodeIds.has(edge.target)),
      editingEdgeId: null,
      saveState: "dirty",
      error: null,
    });
  },

  duplicateNode: (id) => {
    const node = get().nodes.find((item) => item.id === id);
    if (!node) return;
    const cloned = cloneData(node.data as NodeData);
    const nextData = cloned.kind === "host" ? { ...cloned, attack: false } : cloned;
    const copy: AppNode = {
      id: crypto.randomUUID(),
      type: node.type,
      position: { x: node.position.x + 36, y: node.position.y + 36 },
      ...shapeProps(nextData, node.width, node.height),
      data: nextData,
      selected: true,
    };
    set((state) => ({
      nodes: [...state.nodes.map((item) => ({ ...item, selected: false })), copy],
      edges: state.edges.map((edge) => ({ ...edge, selected: false })),
      saveState: "dirty",
      error: null,
    }));
  },

  selectOnlyNode: (id) =>
    set((state) => ({
      nodes: state.nodes.map((node) => ({ ...node, selected: node.id === id })),
      edges: state.edges.map((edge) => (edge.selected ? { ...edge, selected: false } : edge)),
      editingEdgeId: null,
    })),

  clearSelection: () =>
    set((state) => ({
      nodes: state.nodes.map((node) => (node.selected ? { ...node, selected: false } : node)),
      edges: state.edges.map((edge) => (edge.selected ? { ...edge, selected: false } : edge)),
      editingEdgeId: null,
    })),

  requestFocus: () => set((state) => ({ focusNonce: state.focusNonce + 1 })),

  requestPortFocus: () => set((state) => ({ portFocusNonce: state.portFocusNonce + 1 })),

  newMap: () =>
    set((state) => ({
      engagementName: blank.engagementName,
      nodes: [],
      edges: [],
      filePath: null,
      activeMapId: null,
      saveState: "saved",
      error: null,
      editingEdgeId: null,
      clipboard: null,
      pasteGeneration: 0,
      viewEpoch: state.viewEpoch + 1,
    })),

  toDocument: () => {
    const state = get();
    return {
      version: MAP_VERSION,
      engagementName: state.engagementName.trim() || "Untitled map",
      nodes: state.nodes.map((node) => {
        const width =
          typeof node.width === "number"
            ? node.width
            : node.data.kind === "shape"
              ? node.measured?.width ?? SHAPE_DEFAULTS[node.data.shape].width
              : undefined;
        const height =
          typeof node.height === "number"
            ? node.height
            : node.data.kind === "shape"
              ? node.measured?.height ?? SHAPE_DEFAULTS[node.data.shape].height
              : undefined;
        return {
          id: node.id,
          position: node.position,
          ...(width !== undefined ? { width } : {}),
          ...(height !== undefined ? { height } : {}),
          data: node.data as NodeData,
        };
      }),
      edges: state.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle ?? null,
        targetHandle: edge.targetHandle ?? null,
        label: edge.data?.label?.trim() ?? "",
        ...(edge.data?.kind && edge.data.kind !== "attack" ? { kind: edge.data.kind } : {}),
        ...(edge.data?.detection && edge.data.detection !== "none" ? { detection: edge.data.detection } : {}),
        ...(edge.data?.technique?.trim() ? { technique: edge.data.technique.trim() } : {}),
        ...(edge.data?.detectionNote?.trim() ? { detectionNote: edge.data.detectionNote.trim() } : {}),
      })),
    };
  },
}));
