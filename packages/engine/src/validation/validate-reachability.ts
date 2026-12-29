import { NODE_TYPES, VALIDATION_CODES } from "@flowscope/shared";

import type { ValidationError } from "@flowscope/shared";

import type { WorkflowGraph } from "../graph/graph.types.js";

export function validateReachability(graph: WorkflowGraph): ValidationError[] {
  const errors: ValidationError[] = [];

  const visited = new Set<string>();

  const queue: string[] = [];

  // Find the trigger node
  for (const node of graph.nodeMap.values()) {
    if (node.type === NODE_TYPES.MANUAL_TRIGGER) {
      queue.push(node.id);
    }
  }

  // Trigger count is validated by validateEndpoints
  if (queue.length !== 1) {
    return errors;
  }

  const triggerId = queue[0];

  if (triggerId === undefined) {
    return errors;
  }

  visited.add(triggerId);

  // Perform BFS
  let head = 0;

  while (head < queue.length) {
    const currentNode = queue[head];
    head++;

    if (currentNode === undefined) {
      continue;
    }

    const outgoingEdges = graph.adjacencyList.get(currentNode) ?? [];

    for (const edge of outgoingEdges) {
      const neighbour = edge.target;

      if (!visited.has(neighbour)) {
        visited.add(neighbour);
        queue.push(neighbour);
      }
    }
  }

  // Identify unreachable nodes
  for (const node of graph.nodeMap.values()) {
    if (!visited.has(node.id)) {
      errors.push({
        code: VALIDATION_CODES.UNREACHABLE_NODE,
        message: `Node "${node.label}" is unreachable from the trigger.`,
        nodeId: node.id,
      });
    }
  }

  return errors;
}
