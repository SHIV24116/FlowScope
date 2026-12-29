import type { WorkflowGraph, TopologicalSortResult } from "./graph.types.js";

export function topologicalSort(graph: WorkflowGraph): TopologicalSortResult {
  const sortedOrder: string[] = [];

  const queue: string[] = [];

  // Copy the original in-degree map
  const inDegree = new Map(graph.inDegree);

  // Step 1: Enqueue all zero-in-degree nodes
  for (const [nodeId, degree] of inDegree) {
    if (degree === 0) {
      queue.push(nodeId);
    }
  }

  // Step 2: Process nodes in dependency order
  let head = 0;

  while (head < queue.length) {
    const currentNode = queue[head];
    head++;

    if (currentNode === undefined) {
      continue;
    }

    sortedOrder.push(currentNode);

    const outgoingEdges = graph.adjacencyList.get(currentNode) ?? [];

    // Step 3: Reduce neighbouring in-degrees
    for (const edge of outgoingEdges) {
      const neighbour = edge.target;

      const currentDegree = inDegree.get(neighbour);

      if (currentDegree === undefined) {
        throw new Error(`Missing in-degree for node: ${neighbour}`);
      }

      const updatedDegree = currentDegree - 1;

      inDegree.set(neighbour, updatedDegree);

      // Step 4: Enqueue newly available nodes
      if (updatedDegree === 0) {
        queue.push(neighbour);
      }
    }
  }

  // Step 5: Detect cycles
  const hasCycle = sortedOrder.length !== graph.nodeMap.size;

  return {
    sortedOrder,
    hasCycle,
  };
}
