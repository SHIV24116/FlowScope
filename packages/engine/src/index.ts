import { EXECUTION_STATUSES } from "@flowscope/shared";
import type { ExecutionStatus } from "@flowscope/shared";

export function getInitialExecutionStatus(): ExecutionStatus {
  return EXECUTION_STATUSES.PENDING;
}

export { buildGraph } from "./graph/build-graph.js";

export type { WorkflowGraph } from "./graph/graph.types.js";

export { validateStructure } from "./validation/validate-structure.js";

export { validateEndpoints } from "./validation/validate-endpoints.js";

export { validateBranches } from "./validation/validate-branches.js";

export { validateReachability } from "./validation/validate-reachability.js";

export { topologicalSort } from "./graph/topological-sort.js";

export type { TopologicalSortResult } from "./graph/graph.types.js";

export { validateCycles } from "./validation/validate-cycles.js";

export { validateWorkflow } from "./validation/validate-workflow.js";
