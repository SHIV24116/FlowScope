import { NODE_TYPES, VALIDATION_CODES } from "@flowscope/shared";

import type { ValidationError } from "@flowscope/shared";

import type { WorkflowGraph } from "../graph/graph.types.js";

const MAX_DELAY_MS = 60_000;
const MAX_ATTEMPTS = 10;

export function validateRequestConfig(graph: WorkflowGraph): ValidationError[] {
  const errors: ValidationError[] = [];

  for (const node of graph.nodeMap.values()) {
    // Only mock request nodes support these configurations.
    if (node.type !== NODE_TYPES.MOCK_REQUEST) {
      continue;
    }

    const { retryPolicy, failureSimulation, timeoutMs } = node.config;

    // Validate retry policy.
    if (retryPolicy !== undefined) {
      if (
        retryPolicy === null ||
        !Number.isInteger(retryPolicy.maxAttempts) ||
        retryPolicy.maxAttempts < 1 ||
        retryPolicy.maxAttempts > MAX_ATTEMPTS ||
        !Number.isInteger(retryPolicy.initialDelayMs) ||
        retryPolicy.initialDelayMs < 0 ||
        retryPolicy.initialDelayMs > MAX_DELAY_MS ||
        !Number.isFinite(retryPolicy.backoffMultiplier) ||
        retryPolicy.backoffMultiplier < 1 ||
        retryPolicy.backoffMultiplier > 10 ||
        !Number.isInteger(retryPolicy.maxDelayMs) ||
        retryPolicy.maxDelayMs < retryPolicy.initialDelayMs ||
        retryPolicy.maxDelayMs > MAX_DELAY_MS
      ) {
        errors.push({
          code: VALIDATION_CODES.INVALID_RETRY_POLICY,
          message: `Invalid retry policy for node "${node.id}".`,
          nodeId: node.id,
        });
      }
    }

    // Validate failure simulation.
    if (failureSimulation !== undefined) {
      if (
        failureSimulation === null ||
        !Number.isSafeInteger(failureSimulation.failFirstAttempts) ||
        failureSimulation.failFirstAttempts < 0 ||
        !Number.isInteger(failureSimulation.failureStatusCode) ||
        failureSimulation.failureStatusCode < 400 ||
        failureSimulation.failureStatusCode > 599 ||
        !Number.isInteger(failureSimulation.latencyMs) ||
        failureSimulation.latencyMs < 0 ||
        failureSimulation.latencyMs > MAX_DELAY_MS
      ) {
        errors.push({
          code: VALIDATION_CODES.INVALID_FAILURE_SIMULATION,
          message: `Invalid failure simulation for node "${node.id}".`,
          nodeId: node.id,
        });
      }
    }

    // Validate request timeout.
    if (
      timeoutMs !== undefined &&
      (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > MAX_DELAY_MS)
    ) {
      errors.push({
        code: VALIDATION_CODES.INVALID_TIMEOUT,
        message: `Invalid timeout for node "${node.id}".`,
        nodeId: node.id,
      });
    }
  }

  return errors;
}
