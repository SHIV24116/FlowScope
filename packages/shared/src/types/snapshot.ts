import type { Workflow } from "./workflow.js";
import type { WorkflowExecution } from "./execution.js";

export interface ExecutionSnapshot {
  id: string;
  workflowId: string;
  executionId: string;
  createdAt: string;
  version: number;
  workflow: Workflow;
  execution: WorkflowExecution;
  replayOf?: string;
}
