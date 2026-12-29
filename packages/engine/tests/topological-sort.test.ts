import { describe, expect, it } from "vitest";

import { EDGE_BRANCHES } from "@flowscope/shared";

import { buildGraph } from "../src/graph/build-graph.js";

import { topologicalSort } from "../src/graph/topological-sort.js";

import { workshopRegistrationWorkflow } from "../src/examples/workshop-registration.js";

describe("topologicalSort", () => {
  // Test 1
  it("should return all nodes for a valid DAG", () => {
    const graph = buildGraph(workshopRegistrationWorkflow);

    const result = topologicalSort(graph);

    expect(result.hasCycle).toBe(false);
    expect(result.sortedOrder).toHaveLength(6);

    expect(new Set(result.sortedOrder)).toEqual(new Set(graph.nodeMap.keys()));
  });

  // Test 2
  it("should place every source before its target", () => {
    const graph = buildGraph(workshopRegistrationWorkflow);

    const { sortedOrder } = topologicalSort(graph);

    for (const edge of workshopRegistrationWorkflow.edges) {
      const sourceIndex = sortedOrder.indexOf(edge.source);
      const targetIndex = sortedOrder.indexOf(edge.target);

      expect(sourceIndex).toBeGreaterThanOrEqual(0);
      expect(sourceIndex).toBeLessThan(targetIndex);
    }
  });

  // Test 3
  it("should detect a cycle", () => {
    const workflow = structuredClone(workshopRegistrationWorkflow);

    workflow.edges.push({
      id: "edge-6",
      source: "email",
      target: "reservation",
      branch: EDGE_BRANCHES.ALWAYS,
    });

    const graph = buildGraph(workflow);

    const result = topologicalSort(graph);

    expect(result.hasCycle).toBe(true);
    expect(result.sortedOrder.length).toBeLessThan(graph.nodeMap.size);
  });

  // Test 4
  it("should preserve the original in-degree map", () => {
    const graph = buildGraph(workshopRegistrationWorkflow);

    const originalInDegree = new Map(graph.inDegree);

    topologicalSort(graph);

    expect(graph.inDegree).toEqual(originalInDegree);
  });

  // Test 5
  it("should handle an empty graph", () => {
    const workflow = {
      ...workshopRegistrationWorkflow,
      nodes: [],
      edges: [],
    };

    const graph = buildGraph(workflow);

    const result = topologicalSort(graph);

    expect(result.sortedOrder).toEqual([]);
    expect(result.hasCycle).toBe(false);
  });
});
