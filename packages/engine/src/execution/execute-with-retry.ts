// Execute Node
//      │
//      ▼
// Record Attempt
//      │
//   Successful?
//    ├── Yes → Continue workflow
//    └── No
//         │
//      Should retry?
//       ├── No → FAILED
//       └── Yes
//            │
//       Wait for backoff
//            │
//       Execute again ↺

import { NODE_TYPES } from "@flowscope/shared";

import type {
  WorkflowNode,
  JsonObject,
  NodeExecutionResult,
  ExecutionAttempt,
} from "@flowscope/shared";

import type { ExecutorResult } from "../executors/executor.types.js";

import { executeNode } from "./execute-node.js";
import { calculateRetryDelay, shouldRetry } from "./retry-policy.js";
import { delay } from "../utils/delay.js";

export async function executeWithRetry(
  node: WorkflowNode,
  input: JsonObject,
  nodeResult: NodeExecutionResult,
): Promise<ExecutorResult> {
  // Only mock requests support retry policies.
  const policy = node.type === NODE_TYPES.MOCK_REQUEST ? node.config.retryPolicy : undefined;

  const history: ExecutionAttempt[] = [];

  nodeResult.attemptHistory = history;

  let attemptNumber = 0;

  while (true) {
    // Start a new attempt.
    attemptNumber++;

    nodeResult.attempts = attemptNumber;

    const start = Date.now();

    let result: ExecutorResult;

    try {
      result = await executeNode(node, input, attemptNumber);
    } catch (error) {
      result = {
        success: false,
        error: {
          code: "EXECUTION_ERROR",
          message: error instanceof Error ? error.message : "Unknown execution error",
        },
      };
    }

    const end = Date.now();

    // Record the completed attempt.
    history.push({
      attemptNumber,
      status: result.success ? "SUCCESS" : "FAILED",
      error: result.success ? null : result.error,
      startedAt: new Date(start).toISOString(),
      completedAt: new Date(end).toISOString(),
      durationMs: end - start,
    });

    // Stop immediately after success.
    if (result.success) {
      return result;
    }

    // Stop if retries are unavailable or exhausted.
    if (!policy || !shouldRetry(policy, attemptNumber, result.error)) {
      return result;
    }

    // Wait before the next attempt.
    const retryDelay = calculateRetryDelay(policy, attemptNumber);

    await delay(retryDelay);
  }
}
