import type { EdgeBranch } from "../constants/edge-branches.js";

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  branch: EdgeBranch;
}
