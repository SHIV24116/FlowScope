import { NODE_TYPES, EDGE_BRANCHES, VALIDATION_CODES } from "@flowscope/shared";

import type { ValidationError } from "@flowscope/shared";

import type { WorkflowGraph } from "../graph/graph.types.js";

export function validateBranches(graph: WorkflowGraph): ValidationError[] {
  const errors: ValidationError[] = [];

  for (const node of graph.nodeMap.values()) {
    const outgoingEdges = graph.adjacencyList.get(node.id) ?? [];

    // Output nodes are already checked by validateEndpoints
    if (node.type === NODE_TYPES.OUTPUT) {
      continue;
    }

    // Validate condition nodes
    if (node.type === NODE_TYPES.CONDITION) {
      let trueCount = 0;
      let falseCount = 0;

      for (const edge of outgoingEdges) {
        if (edge.branch === EDGE_BRANCHES.TRUE) {
          trueCount++;
        }

        if (edge.branch === EDGE_BRANCHES.FALSE) {
          falseCount++;
        }
      }

      if (trueCount !== 1 || falseCount !== 1 || outgoingEdges.length !== 2) {
        errors.push({
          code: VALIDATION_CODES.INVALID_BRANCH,
          message: `Condition node "${node.label}" must have exactly one TRUE and one FALSE branch.`,
          nodeId: node.id,
        });
      }

      continue;
    }

    // Validate non-condition nodes
    for (const edge of outgoingEdges) {
      if (edge.branch !== EDGE_BRANCHES.ALWAYS) {
        errors.push({
          code: VALIDATION_CODES.INVALID_BRANCH,
          message: `Node "${node.label}" can only have ALWAYS branches.`,
          nodeId: node.id,
          edgeId: edge.id,
        });
      }
    }
  }

  return errors;
}
