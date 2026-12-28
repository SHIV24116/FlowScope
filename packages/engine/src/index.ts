import { EXECUTION_STATUSES } from "@flowscope/shared";
import type { ExecutionStatus } from "@flowscope/shared";

export function getInitialExecutionStatus(): ExecutionStatus {
  return EXECUTION_STATUSES.PENDING;
}

export { buildGraph } from "./graph/build-graph.js";

export type { WorkflowGraph } from "./graph/graph.types.js";
