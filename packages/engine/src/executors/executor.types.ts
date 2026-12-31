import type { WorkflowNode, JsonObject, ExecutionError, EdgeBranch } from "@flowscope/shared";

export interface ExecutorInput<T extends WorkflowNode> {
  node: T;
  input: JsonObject;
  attemptNumber?: number;
}

export interface ExecutorSuccess {
  success: true;
  output: JsonObject;
  branch: EdgeBranch;
}

export interface ExecutorFailure {
  success: false;
  error: ExecutionError;
}

export type ExecutorResult = ExecutorSuccess | ExecutorFailure;

export type NodeExecutor<T extends WorkflowNode> = (
  params: ExecutorInput<T>,
) => Promise<ExecutorResult>;
