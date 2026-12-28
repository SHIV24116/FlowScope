import type { WorkflowNode } from "./node.js";
import type { WorkflowEdge } from "./edge.js";

export interface Workflow {
  id: string;
  name: string;
  description?: string; // ? makes it optional
  nodes: WorkflowNode[]; // every node must satisfy one of the 5 supported node types
  edges: WorkflowEdge[]; // similarly edges should satisfy supported edge types
}
