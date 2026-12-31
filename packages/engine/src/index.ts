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

export { createExecutionContext, getExecutionResult } from "./execution/execution-context.js";

export type { ExecutionContext } from "./execution/execution-context.js";

export type {
  ExecutorInput,
  ExecutorSuccess,
  ExecutorFailure,
  ExecutorResult,
  NodeExecutor,
} from "./executors/executor.types.js";

export { executeManualTrigger } from "./executors/manual-trigger.js";

export { executeMockRequest } from "./executors/mock-request.js";

export { executeOutput } from "./executors/output.js";

export { executeNode } from "./execution/execute-node.js";

export { executeWorkflow } from "./execution/execute-workflow.js";

//-----------------------------day 5------------

export { evaluateCondition } from "./executors/evaluate-condition.js";

export { executeCondition } from "./executors/condition.js";

export { executeTransform } from "./executors/transform.js";

// Day 6

export { validateRequestConfig } from "./validation/validate-request-config.js";

export { simulateFailure } from "./executors/simulate-failure.js";

export { delay } from "./utils/delay.js";

export { isRetryableError, calculateRetryDelay, shouldRetry } from "./execution/retry-policy.js";

// Day 7

export { createSnapshot } from "./snapshots/create-snapshot.js";

export { executeWithSnapshot } from "./snapshots/execute-with-snapshot.js";

export { replayWorkflow } from "./snapshots/replay-workflow.js";

export { completeWorkshopWorkflow } from "./examples/complete-workshop.js";
