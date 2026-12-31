import type { ExecutionSnapshot, Workflow, WorkflowExecution } from "@flowscope/shared";

export function createSnapshot(
  snapshotId: string,
  workflow: Workflow,
  execution: WorkflowExecution,
): ExecutionSnapshot {
  // Ensure the execution belongs to this workflow.
  if (workflow.id !== execution.workflowId) {
    throw new Error("Workflow and execution IDs do not match.");
  }

  // Prevent snapshots of incomplete executions.
  if (execution.status !== "SUCCESS" && execution.status !== "FAILED") {
    throw new Error("Cannot snapshot an incomplete execution.");
  }

  return {
    id: snapshotId,
    workflowId: workflow.id,
    executionId: execution.id,
    createdAt: new Date().toISOString(),
    version: 1,
    workflow: structuredClone(workflow), //structuredClone() creates independent copies, preserving the original data.
    execution: structuredClone(execution), //Without deep copying, shared object references could change the historical configuration too.
  };
}
