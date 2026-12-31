// //                executeNode()
//                         │
//                 switch(node.type)
//                         │
//        ┌────────┬───────┼────────┬────────┐
//        ▼        ▼       ▼        ▼        ▼
//     Trigger   Mock   Condition Transform Output
//        │        │       │        │        │
//        └────────┴───────┼────────┴────────┘
//                         ▼
//                  ExecutorResult

//execution flow:
// executeNode()
//     │
//     ▼
// executeMockRequest()
//     │
//     ▼
// simulateFailure()
//     │
//     ▼
// Determine HTTP status
//     │
//     ├── 2xx → SUCCESS
//     └── Other → FAILED
import { NODE_TYPES } from "@flowscope/shared";

import type { WorkflowNode, JsonObject } from "@flowscope/shared";

import type { ExecutorResult } from "../executors/executor.types.js";

import { executeManualTrigger } from "../executors/manual-trigger.js";
import { executeMockRequest } from "../executors/mock-request.js";
import { executeOutput } from "../executors/output.js";
import { executeCondition } from "../executors/condition.js";
import { executeTransform } from "../executors/transform.js";

function unsupportedNode(_node: never): ExecutorResult {
  return {
    success: false,
    error: {
      code: "UNSUPPORTED_NODE_TYPE",
      message: "Unsupported workflow node type.",
    },
  };
}

export async function executeNode(
  node: WorkflowNode,
  input: JsonObject,
  attemptNumber: number = 1,
): Promise<ExecutorResult> {
  switch (node.type) {
    case NODE_TYPES.MANUAL_TRIGGER:
      return executeManualTrigger({ node, input });

    case NODE_TYPES.MOCK_REQUEST:
      return executeMockRequest({ node, input, attemptNumber });

    case NODE_TYPES.CONDITION:
      return executeCondition({ node, input });

    case NODE_TYPES.TRANSFORM:
      return executeTransform({ node, input });

    case NODE_TYPES.OUTPUT:
      return executeOutput({ node, input });

    default:
      return unsupportedNode(node);
  }
}
