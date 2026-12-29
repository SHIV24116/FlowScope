import { NODE_TYPES, VALIDATION_CODES } from "@flowscope/shared";
import type { ValidationError } from "@flowscope/shared";

import type { WorkflowGraph } from "../graph/graph.types.js";

export function validateEndpoints(graph: WorkflowGraph): ValidationError[] {
  const errors: ValidationError[] = [];

  let triggerCount = 0;
  let outputCount = 0;

  // Check for an empty workflow
  if (graph.nodeMap.size === 0) {
    errors.push({
      code: VALIDATION_CODES.EMPTY_WORKFLOW,
      message: "Workflow must contain at least one node.",
    });

    return errors;
  }

  // Validate individual nodes
  for (const node of graph.nodeMap.values()) {
    const incomingCount = graph.inDegree.get(node.id) ?? 0;

    const outgoingCount = graph.adjacencyList.get(node.id)?.length ?? 0;

    // Validate trigger nodes
    if (node.type === NODE_TYPES.MANUAL_TRIGGER) {
      triggerCount++;

      if (incomingCount > 0) {
        errors.push({
          code: VALIDATION_CODES.INVALID_TRIGGER,
          message: "Trigger nodes cannot have incoming connections.",
          nodeId: node.id,
        });
      }
    }

    // Validate output nodes
    if (node.type === NODE_TYPES.OUTPUT) {
      outputCount++;

      if (outgoingCount > 0) {
        errors.push({
          code: VALIDATION_CODES.INVALID_OUTPUT,
          message: "Output nodes cannot have outgoing connections.",
          nodeId: node.id,
        });
      }
    }

    // Check missing outgoing connections
    if (node.type !== NODE_TYPES.OUTPUT && outgoingCount === 0) {
      errors.push({
        code: VALIDATION_CODES.MISSING_CONNECTION,
        message: `Node "${node.label}" requires an outgoing connection.`,
        nodeId: node.id,
      });
    }
  }

  // Validate total trigger count
  if (triggerCount === 0) {
    errors.push({
      code: VALIDATION_CODES.MISSING_TRIGGER,
      message: "Workflow must contain a trigger node.",
    });
  }

  if (triggerCount > 1) {
    errors.push({
      code: VALIDATION_CODES.MULTIPLE_TRIGGERS,
      message: "Workflow must contain exactly one trigger node.",
    });
  }

  // Validate total output count
  if (outputCount === 0) {
    errors.push({
      code: VALIDATION_CODES.MISSING_OUTPUT,
      message: "Workflow must contain at least one output node.",
    });
  }

  return errors;
}
