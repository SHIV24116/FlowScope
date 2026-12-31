//          Mock Request
//               │
//       Check status code
//               │
//        ┌──────┴──────┐
//       2xx          Other
//        │              │
//     Success         Failure
//        │              │
//  Return output    Return error

// Mock Request
//       │
//       ▼
// Determine HTTP status
//       │
//       ▼
// Latency > Timeout?
//       │
//    ┌──┴───┐
//   YES     NO
//    │       │
// Wait for  Wait for
// timeout   latency
//    │       │
//    ▼       ▼
// TIMEOUT   HTTP response

import { EDGE_BRANCHES } from "@flowscope/shared";

import type { MockRequestNode } from "@flowscope/shared";
import type { NodeExecutor } from "./executor.types.js";

import { simulateFailure } from "./simulate-failure.js";
import { delay } from "../utils/delay.js";

export const executeMockRequest: NodeExecutor<MockRequestNode> = async ({
  node,
  attemptNumber = 1,
}) => {
  const { response, failureSimulation, timeoutMs } = node.config;

  const statusCode = simulateFailure(node.config, attemptNumber);

  const latencyMs = failureSimulation?.latencyMs ?? 0;

  // Validate HTTP status code.
  if (!Number.isInteger(statusCode) || statusCode < 100 || statusCode > 599) {
    return {
      success: false,
      error: {
        code: "INVALID_STATUS_CODE",
        message: `Invalid HTTP status code: ${statusCode}`,
      },
    };
  }

  // Simulate request timeout.
  if (timeoutMs !== undefined && latencyMs > timeoutMs) {
    await delay(timeoutMs);

    return {
      success: false,
      error: {
        code: "REQUEST_TIMEOUT",
        message: `Request "${node.label}" timed out after ${timeoutMs}ms.`,
      },
    };
  }

  // Simulate network latency.
  await delay(latencyMs);

  // Handle successful responses.
  if (statusCode >= 200 && statusCode < 300) {
    return {
      success: true,
      output: response,
      branch: EDGE_BRANCHES.ALWAYS,
    };
  }

  // Handle unsuccessful responses.
  return {
    success: false,
    error: {
      code: `HTTP_${statusCode}`,
      message: `Mock request "${node.label}" returned HTTP ${statusCode}.`,
    },
  };
};
