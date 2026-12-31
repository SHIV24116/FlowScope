import { NODE_TYPES } from "@flowscope/shared";

import type { ExecutionSnapshot, MockRequestConfig } from "@flowscope/shared";

import { runWorkflow } from "../execution/execute-workflow.js";

import { createSnapshot } from "./create-snapshot.js";

export async function replayWorkflow(
  executionId: string,
  snapshot: ExecutionSnapshot,
  nodeId: string,
  updatedConfig: MockRequestConfig,
): Promise<ExecutionSnapshot> {
  // Replay requires a failed execution.
  if (snapshot.execution.status !== "FAILED") {
    throw new Error("Only failed executions can be replayed.");
  }

  // Each replay requires a new execution ID.
  if (executionId === snapshot.executionId) {
    throw new Error("Replay requires a new execution ID.");
  }

  // Verify snapshot compatibility.
  if (
    snapshot.version !== 1 ||
    snapshot.workflowId !== snapshot.workflow.id ||
    snapshot.execution.workflowId !== snapshot.workflow.id ||
    snapshot.executionId !== snapshot.execution.id
  ) {
    throw new Error("Invalid or unsupported execution snapshot.");
  }

  // Support one failed node for the MVP.
  const failedNodes = snapshot.execution.nodeResults.filter((result) => result.status === "FAILED");

  if (failedNodes.length !== 1) {
    throw new Error("Replay requires exactly one failed node.");
  }

  if (failedNodes[0]?.nodeId !== nodeId) {
    throw new Error("Selected node is not the failed node.");
  }

  // Preserve the original snapshot.
  const workflow = structuredClone(snapshot.workflow);

  const node = workflow.nodes.find((entry) => entry.id === nodeId);

  if (!node || node.type !== NODE_TYPES.MOCK_REQUEST) {
    throw new Error("Replay currently supports mock request nodes only.");
  }

  // Replace the failed request's configuration.
  node.config = structuredClone(updatedConfig);

  // Execute using previously saved results.
  const execution = await runWorkflow(
    executionId,
    workflow,
    structuredClone(snapshot.execution.input),
    snapshot,
  );

  // Create an independent snapshot for the replay.
  const replaySnapshot = createSnapshot(`snapshot-${executionId}`, workflow, execution);

  // Link the replay to its original snapshot.
  replaySnapshot.replayOf = snapshot.id;

  return replaySnapshot;
}
