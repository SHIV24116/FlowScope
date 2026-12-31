import { EXECUTION_STATUSES, WORKFLOW_STATUSES } from "@flowscope/shared";

import type { Workflow, WorkflowExecution, JsonObject, ExecutionSnapshot } from "@flowscope/shared";

import { validateWorkflow } from "../validation/validate-workflow.js";

import { buildGraph } from "../graph/build-graph.js";

import { topologicalSort } from "../graph/topological-sort.js";

import { createExecutionContext, getExecutionResult } from "./execution-context.js";

import { executeWithRetry } from "./execute-with-retry.js";

export async function executeWorkflow(
  executionId: string,
  workflow: Workflow,
  input: JsonObject = {},
): Promise<WorkflowExecution> {
  return runWorkflow(executionId, workflow, input);
}

export async function runWorkflow(
  executionId: string,
  workflow: Workflow,
  input: JsonObject,
  previousSnapshot?: ExecutionSnapshot,
): Promise<WorkflowExecution> {
  // Step 1: Validate workflow
  const validation = validateWorkflow(workflow);

  if (!validation.isValid) {
    throw new Error(validation.errors.map((error) => error.message).join("; "));
  }

  // Step 2: Construct graph and determine execution order
  const graph = buildGraph(workflow);

  const { sortedOrder } = topologicalSort(graph);

  // Step 3: Check currently supported workflow features
  for (const node of graph.nodeMap.values()) {
    if ((graph.inDegree.get(node.id) ?? 0) > 1) {
      throw new Error("Multiple incoming connections are not supported yet.");
    }
  }
  // Step 4: Create execution context
  const context = createExecutionContext(executionId, workflow, graph, input);

  const workflowStart = Date.now();

  context.execution.status = WORKFLOW_STATUSES.RUNNING;
  context.execution.startedAt = new Date(workflowStart).toISOString();

  let hasFailed = false;

  // Retrieve saved execution results during replay.
  const previousResults = new Map(
    previousSnapshot?.execution.nodeResults.map((result) => [result.nodeId, result] as const) ?? [],
  );

  // A partial snapshot could cause a completed request to run twice.
  if (
    previousSnapshot &&
    (previousResults.size !== previousSnapshot.execution.nodeResults.length ||
      previousResults.size !== graph.nodeMap.size ||
      sortedOrder.some((id) => !previousResults.has(id)))
  ) {
    throw new Error("Snapshot results do not match the workflow nodes.");
  }

  // Step 5: Execute nodes in topological order
  for (const nodeId of sortedOrder) {
    const node = graph.nodeMap.get(nodeId);

    const nodeResult = context.nodeResults.get(nodeId);

    if (!node || !nodeResult) {
      throw new Error(`Missing execution data for node: ${nodeId}`);
    }

    // Keep completed work and inactive branches independent of the original snapshot.
    const previous = previousResults.get(nodeId);
    if (
      previous &&
      (previous.status === EXECUTION_STATUSES.SUCCESS ||
        previous.status === EXECUTION_STATUSES.SKIPPED)
    ) {
      context.nodeResults.set(nodeId, { ...structuredClone(previous), reused: true });

      // Only the failed node needs an active edge from a reused parent.
      // Its descendants will follow the new execution's branch decisions.
      if (previous.status === EXECUTION_STATUSES.SUCCESS) {
        for (const edge of graph.adjacencyList.get(nodeId) ?? []) {
          if (previousResults.get(edge.target)?.status === EXECUTION_STATUSES.FAILED) {
            context.activeEdges.add(edge.id);
          }
        }
      }
      continue;
    }

    // Step 6: Resolve input from the preceding node
    const incomingEdges = graph.reverseAdjacencyList.get(nodeId) ?? [];

    const incomingEdge = incomingEdges[0];

    let nodeInput: JsonObject = input;

    if (incomingEdge) {
      const parentResult = context.nodeResults.get(incomingEdge.source);

      if (!parentResult) {
        throw new Error(`Missing parent result: ${incomingEdge.source}`);
      }

      // A failed dependency blocks execution
      if (
        parentResult.status === EXECUTION_STATUSES.FAILED ||
        parentResult.status === EXECUTION_STATUSES.BLOCKED
      ) {
        nodeResult.status = EXECUTION_STATUSES.BLOCKED;
        continue;
      }

      // An inactive branch skips execution
      if (!context.activeEdges.has(incomingEdge.id)) {
        nodeResult.status = EXECUTION_STATUSES.SKIPPED;
        continue;
      }

      // Receive the parent's output
      nodeInput = parentResult.output ?? {};
    }

    // Step 7: Start node execution
    const nodeStart = Date.now();

    nodeResult.status = EXECUTION_STATUSES.RUNNING;
    nodeResult.input = nodeInput;
    nodeResult.startedAt = new Date(nodeStart).toISOString();

    try {
      const result = await executeWithRetry(node, nodeInput, nodeResult);

      if (result.success) {
        nodeResult.status = EXECUTION_STATUSES.SUCCESS;
        nodeResult.output = result.output;

        // Activate matching outgoing edges
        const outgoingEdges = graph.adjacencyList.get(nodeId) ?? [];

        for (const edge of outgoingEdges) {
          if (edge.branch === result.branch) {
            context.activeEdges.add(edge.id);
          }
        }
      } else {
        nodeResult.status = EXECUTION_STATUSES.FAILED;
        nodeResult.error = result.error;
        hasFailed = true;
      }
    } catch (error) {
      nodeResult.status = EXECUTION_STATUSES.FAILED;

      nodeResult.error = {
        code: "EXECUTION_ERROR",
        message: error instanceof Error ? error.message : "Unknown execution error",
      };

      hasFailed = true;
    } finally {
      const nodeEnd = Date.now();

      nodeResult.completedAt = new Date(nodeEnd).toISOString();
      nodeResult.durationMs = nodeEnd - nodeStart;
    }
  }

  // Step 8: Finalise workflow execution
  const workflowEnd = Date.now();

  context.execution.status = hasFailed ? WORKFLOW_STATUSES.FAILED : WORKFLOW_STATUSES.SUCCESS;

  context.execution.completedAt = new Date(workflowEnd).toISOString();

  context.execution.durationMs = workflowEnd - workflowStart;

  return getExecutionResult(context);
}
