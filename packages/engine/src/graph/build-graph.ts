import type { Workflow, WorkflowNode, WorkflowEdge } from "@flowscope/shared";

import type { WorkflowGraph } from "./graph.types.js";

export function buildGraph(workflow: Workflow): WorkflowGraph {
  const nodeMap = new Map<string, WorkflowNode>();

  const adjacencyList = new Map<string, WorkflowEdge[]>();

  const reverseAdjacencyList = new Map<string, WorkflowEdge[]>();

  const inDegree = new Map<string, number>();

  // Step 1: Initialise all nodes
  for (const node of workflow.nodes) {
    if (nodeMap.has(node.id)) {
      throw new Error(`Duplicate node ID: ${node.id}`);
    }

    nodeMap.set(node.id, node);

    adjacencyList.set(node.id, []);

    reverseAdjacencyList.set(node.id, []);

    inDegree.set(node.id, 0);
  }

  // Step 2: Process all edges
  for (const edge of workflow.edges) {
    const { source, target } = edge;

    const outgoingEdges = adjacencyList.get(source);

    const incomingEdges = reverseAdjacencyList.get(target);

    const currentInDegree = inDegree.get(target);

    if (!outgoingEdges) {
      throw new Error(`Source node not found: ${source}`);
    }

    if (!incomingEdges || currentInDegree === undefined) {
      throw new Error(`Target node not found: ${target}`);
    }

    outgoingEdges.push(edge);

    incomingEdges.push(edge);

    inDegree.set(target, currentInDegree + 1);
  }

  // Step 3: Return the constructed graph
  return {
    nodeMap,
    adjacencyList,
    reverseAdjacencyList,
    inDegree,
  };
}
