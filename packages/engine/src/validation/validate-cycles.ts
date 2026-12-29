import { VALIDATION_CODES } from "@flowscope/shared";

import type { ValidationError } from "@flowscope/shared";

import type { WorkflowGraph } from "../graph/graph.types.js";

import { topologicalSort } from "../graph/topological-sort.js";

export function validateCycles(graph: WorkflowGraph): ValidationError[] {
  const { hasCycle } = topologicalSort(graph);

  if (hasCycle) {
    return [
      {
        code: VALIDATION_CODES.CYCLE_DETECTED,
        message: "Workflow contains a circular dependency.",
      },
    ];
  }

  return [];
}
