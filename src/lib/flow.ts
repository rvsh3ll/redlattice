import type { Edge, Node } from "@xyflow/react";
import {
  SHAPE_DEFAULTS,
  type DetectionStatus,
  type EdgeKind,
  type NodeData,
  type NodeKind,
  type StoredEdge,
  type StoredNode,
} from "@/lib/domain";

export type FlowNodeData = NodeData & Record<string, unknown>;

export type AppNode = Node<FlowNodeData, NodeKind>;

export type FlowEdgeData = {
  label: string;
  kind: EdgeKind;
  detection: DetectionStatus;
  technique: string;
  detectionNote: string;
} & Record<string, unknown>;

export type AppEdge = Edge<FlowEdgeData, "labeled">;

export function toFlowNode(node: StoredNode): AppNode {
  const isRect = node.data.kind === "shape" && node.data.shape === "rectangle";
  const defaults = node.data.kind === "shape" ? SHAPE_DEFAULTS[node.data.shape] : null;
  const width = node.width ?? defaults?.width;
  const height = node.height ?? defaults?.height;
  return {
    id: node.id,
    type: node.data.kind,
    position: node.position,
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
    ...(isRect ? { zIndex: -1 } : {}),
    data: node.data,
  };
}

export function toFlowEdge(edge: StoredEdge): AppEdge {
  return {
    id: edge.id,
    type: "labeled",
    source: edge.source,
    target: edge.target,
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
}
