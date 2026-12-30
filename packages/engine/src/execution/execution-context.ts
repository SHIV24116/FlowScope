//   Component	           Responsibility
// Workflow	Defines         what to execute
// WorkflowGraph	        Defines execution dependencies
// ExecutionContext	        Tracks the active execution
// WorkflowExecution	    Represents the execution record

//Each workflow run will receive its own independent context.

import { EXECUTION_STATUSES, WORKFLOW_STATUSES } from "@flowscope/shared";

import type {
  JsonObject,
  NodeExecutionResult,
  Workflow,
  WorkflowExecution,
} from "@flowscope/shared";

import type { WorkflowGraph } from "../graph/graph.types.js";

export interface ExecutionContext {
  execution: Omit<WorkflowExecution, "nodeResults">; //Omit is a built-in TypeScript utility type that creates a new type by excluding specified
  graph: WorkflowGraph;
  nodeResults: Map<string, NodeExecutionResult>;
}

export function createExecutionContext(
  executionId: string,
  workflow: Workflow,
  graph: WorkflowGraph,
  input: JsonObject,
): ExecutionContext {
  const nodeResults = new Map<string, NodeExecutionResult>();

  // Initialise every node
  for (const node of workflow.nodes) {
    nodeResults.set(node.id, {
      nodeId: node.id,
      status: EXECUTION_STATUSES.PENDING,
      input: {},
      output: null,
      error: null,
      startedAt: null,
      completedAt: null,
      durationMs: null,
      attempts: 0,
    });
  }
  return {
    execution: {
      id: executionId,
      workflowId: workflow.id,
      status: WORKFLOW_STATUSES.PENDING,
      input,
      startedAt: null,
      completedAt: null,
      durationMs: null,
    },
    graph,
    nodeResults,
  };
}

export function getExecutionResult(context: ExecutionContext): WorkflowExecution {
  const result: WorkflowExecution = {
    ...context.execution,
    nodeResults: Array.from(context.nodeResults.values()),
  };

  return JSON.parse(JSON.stringify(result)) as WorkflowExecution;
}
