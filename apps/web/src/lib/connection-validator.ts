// Proposed connection
//         │
//         ▼
// Validate connection rules
//         │
//         ▼
//  Build temporary graph
//         │
//         ▼
//    Detect cycles
//         │
//    ┌────┴─────┐
//  Valid      Invalid
//    │           │
//  Accept      Reject

import { NODE_TYPES, EDGE_BRANCHES } from "@flowscope/shared";

import type { Workflow, WorkflowEdge } from "@flowscope/shared";

import { buildGraph, validateCycles } from "@flowscope/engine";

export function validateConnection(workflow: Workflow, edge: WorkflowEdge): string | null {
  const sourceNode = workflow.nodes.find((node) => node.id === edge.source);

  const targetNode = workflow.nodes.find((node) => node.id === edge.target);

  // Check whether both nodes exist.
  if (!sourceNode || !targetNode) {
    return "Connection references a missing node.";
  }

  // Prevent self-loops.
  if (edge.source === edge.target) {
    return "A node cannot connect to itself.";
  }

  // Trigger nodes cannot receive connections.
  if (targetNode.type === NODE_TYPES.MANUAL_TRIGGER) {
    return "Trigger nodes cannot have incoming connections.";
  }

  // Output nodes cannot produce connections.
  if (sourceNode.type === NODE_TYPES.OUTPUT) {
    return "Output nodes cannot have outgoing connections.";
  }

  // Prevent duplicate connections.
  const duplicate = workflow.edges.some(
    (existing) =>
      existing.source === edge.source &&
      existing.target === edge.target &&
      existing.branch === edge.branch,
  );

  if (duplicate) {
    return "This connection already exists.";
  }

  // Only one incoming connection is supported.
  const hasParent = workflow.edges.some((existing) => existing.target === edge.target);

  if (hasParent) {
    return "This node already has an incoming connection.";
  }

  // Validate conditional branches.
  if (sourceNode.type === NODE_TYPES.CONDITION) {
    if (edge.branch !== EDGE_BRANCHES.TRUE && edge.branch !== EDGE_BRANCHES.FALSE) {
      return "Condition nodes require TRUE or FALSE branches.";
    }

    const branchUsed = workflow.edges.some(
      (existing) => existing.source === edge.source && existing.branch === edge.branch,
    );

    if (branchUsed) {
      return `${edge.branch} branch is already connected.`;
    }
  } else if (edge.branch !== EDGE_BRANCHES.ALWAYS) {
    return "This node requires an ALWAYS connection.";
  }

  // Check whether the proposed connection creates a cycle.
  const candidateWorkflow: Workflow = {
    ...workflow,
    edges: [...workflow.edges, edge],
  };

  const graph = buildGraph(candidateWorkflow);

  if (validateCycles(graph).length > 0) {
    return "Circular connections are not allowed.";
  }

  return null;
}
