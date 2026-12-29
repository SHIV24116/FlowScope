//         validateWorkflow()
//                 │
//       ┌─────────┴─────────┐
//       │                   │
// Structural checks    Graph checks
//       │                   │
// ├── Duplicate IDs    ├── Reachability
// ├── Invalid edges    ├── Cycle detection
// ├── Triggers         └── Topological order
// ├── Outputs
// └── Branches
//                 │
//                 ▼
//          ValidationResult

import { VALIDATION_CODES } from "@flowscope/shared";
import type { Workflow, ValidationError } from "@flowscope/shared";

export function validateStructure(workflow: Workflow): ValidationError[] {
  const errors: ValidationError[] = []; //Stores all validation errors encountered while checking the workflow.

  const nodeIds = new Set<string>(); //Stores unique node IDs encountered so far.
  const edgeIds = new Set<string>(); //Stores unique edge IDs.
  const connections = new Set<string>(); //Stores unique connections between nodes, typically represented as strings combining source, target and branch.

  // Validate node IDs
  for (const node of workflow.nodes) {
    if (nodeIds.has(node.id)) {
      errors.push({
        code: VALIDATION_CODES.DUPLICATE_NODE_ID,
        message: `Duplicate node ID: ${node.id}`,
        nodeId: node.id,
      });
    }

    nodeIds.add(node.id);
  }

  // Validate edges
  for (const edge of workflow.edges) {
    const { id, source, target, branch } = edge;

    // Duplicate edge ID
    if (edgeIds.has(id)) {
      errors.push({
        code: VALIDATION_CODES.DUPLICATE_EDGE_ID,
        message: `Duplicate edge ID: ${id}`,
        edgeId: id,
      });
    }

    edgeIds.add(id);

    // Missing source
    if (!nodeIds.has(source)) {
      errors.push({
        code: VALIDATION_CODES.INVALID_SOURCE,
        message: `Source node "${source}" does not exist.`,
        edgeId: id,
      });
    }

    // Missing target
    if (!nodeIds.has(target)) {
      errors.push({
        code: VALIDATION_CODES.INVALID_TARGET,
        message: `Target node "${target}" does not exist.`,
        edgeId: id,
      });
    }

    // Self-loop
    if (source === target) {
      errors.push({
        code: VALIDATION_CODES.SELF_LOOP,
        message: `Node "${source}" cannot connect to itself.`,
        nodeId: source,
        edgeId: id,
      });
    }

    // Duplicate connection
    const connectionKey = JSON.stringify([source, target, branch]);

    if (connections.has(connectionKey)) {
      errors.push({
        code: VALIDATION_CODES.DUPLICATE_EDGE,
        message: `Duplicate connection from "${source}" to "${target}".`,
        edgeId: id,
      });
    }

    connections.add(connectionKey);
  }

  return errors;
}
