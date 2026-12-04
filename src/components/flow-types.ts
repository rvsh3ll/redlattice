import { CredentialNode } from "@/components/nodes/CredentialNode";
import { HostNode } from "@/components/nodes/HostNode";
import { NoteNode } from "@/components/nodes/NoteNode";
import { ShapeNode } from "@/components/nodes/ShapeNode";
import { UserNode } from "@/components/nodes/UserNode";
import { LabeledEdge } from "@/components/edges/LabeledEdge";

export const nodeTypes = {
  host: HostNode,
  user: UserNode,
  credential: CredentialNode,
  note: NoteNode,
  shape: ShapeNode,
};

export const edgeTypes = {
  labeled: LabeledEdge,
};
