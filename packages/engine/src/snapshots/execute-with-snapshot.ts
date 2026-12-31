// executeWithSnapshot()
//         │
//         ├── Copy workflow and input
//         │
//         ├── executeWorkflow()
//         │        └── executeWithRetry()
//         │
//         ├── createSnapshot()
//         │
//         └── Return snapshot

import type { ExecutionSnapshot, Workflow, JsonObject } from "@flowscope/shared";

import { executeWorkflow } from "../execution/execute-workflow.js";

import { createSnapshot } from "./create-snapshot.js";

export async function executeWithSnapshot(
  executionId: string,
  workflow: Workflow,
  input: JsonObject = {},
): Promise<ExecutionSnapshot> {
  // Preserve the workflow and input before execution.
  const workflowCopy = structuredClone(workflow);
  const inputCopy = structuredClone(input);

  // Execute the preserved workflow.
  const execution = await executeWorkflow(executionId, workflowCopy, inputCopy);

  // Capture the completed execution.
  return createSnapshot(`snapshot-${executionId}`, workflowCopy, execution);
}
