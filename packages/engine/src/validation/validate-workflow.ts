//////// VALIDATION PIPELINE
//
//            validateWorkflow()
//                    │
//                    ▼
//           validateStructure()
//                    │
//           Structural errors?
//              /          \
//            Yes           No
//             │             │
//        Return errors   buildGraph()
//                            │
//                    validateEndpoints()
//                            │
//                    validateBranches()
//                            │
//                  validateReachability()
//                            │
//                     validateCycles()
//                            │
//                   ValidationResult

import type { Workflow, ValidationResult } from "@flowscope/shared";

import { buildGraph } from "../graph/build-graph.js";

import { validateStructure } from "./validate-structure.js";
import { validateEndpoints } from "./validate-endpoints.js";
import { validateBranches } from "./validate-branches.js";
import { validateReachability } from "./validate-reachability.js";
import { validateCycles } from "./validate-cycles.js";

import { validateRequestConfig } from "./validate-request-config.js";

export function validateWorkflow(workflow: Workflow): ValidationResult {
  // Step 1: Validate the original workflow structure
  const errors = validateStructure(workflow);

  // Step 2: Stop if structural errors exist
  if (errors.length > 0) {
    return {
      isValid: false,
      errors,
    };
  }

  // Step 3: Construct the graph
  const graph = buildGraph(workflow);

  // Step 4: Collect graph validation errors
  errors.push(
    ...validateEndpoints(graph),
    ...validateBranches(graph),
    ...validateReachability(graph),
    ...validateCycles(graph),
    ...validateRequestConfig(graph),
  );

  // Step 5: Return the final result
  return {
    isValid: errors.length === 0,
    errors,
  };
}
