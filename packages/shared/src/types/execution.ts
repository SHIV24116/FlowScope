import type { ExecutionStatus } from "../index.js";

import type { WorkflowStatus } from "../constants/workflow-statuses.js";

import type { JsonObject } from "./node.js";

export interface ExecutionError {
  //Represents an error encountered during execution.
  code: string;
  message: string;
}

export interface NodeExecutionResult {
  //Stores the execution details of an individual node.
  nodeId: string;
  status: ExecutionStatus;
  input: JsonObject;
  output: JsonObject | null;
  error: ExecutionError | null;
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
  attempts: number;
  attemptHistory?: ExecutionAttempt[]; //stores what happened during each attempt.
  reused?: boolean;
}

export interface WorkflowExecution {
  //Represents an entire workflow run.
  id: string;
  workflowId: string;
  status: WorkflowStatus;
  input: JsonObject;
  nodeResults: NodeExecutionResult[];
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
}

export interface ExecutionAttempt {
  attemptNumber: number;
  status: "SUCCESS" | "FAILED";
  error: ExecutionError | null;
  startedAt: string;
  completedAt: string;
  durationMs: number;
}
