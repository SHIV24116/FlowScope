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

import { EDGE_BRANCHES } from "@flowscope/shared";
import type { MockRequestNode } from "@flowscope/shared";
import type { NodeExecutor } from "./executor.types.js";

export const executeMockRequest: NodeExecutor<MockRequestNode> = async ({ node }) => {
  const { statusCode, response } = node.config;
  // Validate the configured status code
  if (!Number.isInteger(statusCode) || statusCode < 100 || statusCode > 599) {
    return {
      success: false,
      error: {
        code: "INVALID_STATUS_CODE",
        message: `Invalid HTTP status code: ${statusCode}`,
      },
    };
  }
  // Handle successful responses
  if (statusCode >= 200 && statusCode < 300) {
    return {
      success: true,
      output: response,
      branch: EDGE_BRANCHES.ALWAYS,
    };
  }

  // Handle unsuccessful responses
  return {
    success: false,
    error: {
      code: `HTTP_${statusCode}`,
      message: `Mock request "${node.label}" returned HTTP ${statusCode}.`,
    },
  };
};
