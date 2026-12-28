// import { describe, it, expect } from "vitest";
// describe("Addition", () => {
//   it("should add two numbers", () => {
//     expect(2 + 3).toBe(5);
//   });
// });

import { describe, expect, it } from "vitest";
import { buildGraph } from "../src/graph/build-graph.js";
import { workshopRegistrationWorkflow } from "../src/examples/workshop-registration.js";

describe("buildGraph", () => {
  // Test 1: Verify node count
  it("should construct a graph with all workflow nodes", () => {
    const graph = buildGraph(workshopRegistrationWorkflow);

    expect(graph.nodeMap.size).toBe(6);
  });

  // Test 2: Verify node lookup
  it("should store nodes using their IDs", () => {
    const graph = buildGraph(workshopRegistrationWorkflow);

    const node = graph.nodeMap.get("eligibility");

    expect(node?.type).toBe("CONDITION");
  });

  // Test 3: Verify outgoing connections
  it("should construct the adjacency list correctly", () => {
    const graph = buildGraph(workshopRegistrationWorkflow);

    const edges = graph.adjacencyList.get("eligibility");

    const targets = edges?.map((edge) => edge.target);

    expect(targets).toEqual(["reservation", "waitlist"]);
  });

  // Test 4: Verify incoming connections
  it("should construct the reverse adjacency list correctly", () => {
    const graph = buildGraph(workshopRegistrationWorkflow);

    const edges = graph.reverseAdjacencyList.get("email");

    const sources = edges?.map((edge) => edge.source);

    expect(sources).toEqual(["reservation"]);
  });

  // Test 5: Verify in-degrees
  it("should calculate the in-degree of every node", () => {
    const graph = buildGraph(workshopRegistrationWorkflow);

    expect(graph.inDegree.get("trigger")).toBe(0);
    expect(graph.inDegree.get("eligibility")).toBe(1);
    expect(graph.inDegree.get("reservation")).toBe(1);
    expect(graph.inDegree.get("email")).toBe(1);
    expect(graph.inDegree.get("success")).toBe(1);
    expect(graph.inDegree.get("waitlist")).toBe(1);
  });

  // Test 6: Verify terminal nodes
  it("should initialise empty outgoing lists for terminal nodes", () => {
    const graph = buildGraph(workshopRegistrationWorkflow);

    expect(graph.adjacencyList.get("success")).toEqual([]);
    expect(graph.adjacencyList.get("waitlist")).toEqual([]);
  });

  // Test 7: Duplicate node IDs
  it("should reject duplicate node IDs", () => {
    const workflow = {
      ...workshopRegistrationWorkflow,
      nodes: [...workshopRegistrationWorkflow.nodes, ...workshopRegistrationWorkflow.nodes],
    };

    expect(() => buildGraph(workflow)).toThrow("Duplicate node ID: trigger");
  });

  // Test 8: Missing source node
  it("should reject edges with a missing source node", () => {
    const workflow = {
      ...workshopRegistrationWorkflow,
      edges: workshopRegistrationWorkflow.edges.map((edge) => ({
        ...edge,
        source: "missing-node",
      })),
    };

    expect(() => buildGraph(workflow)).toThrow("Source node not found: missing-node");
  });

  // Test 9: Missing target node
  it("should reject edges with a missing target node", () => {
    const workflow = {
      ...workshopRegistrationWorkflow,
      edges: workshopRegistrationWorkflow.edges.map((edge) => ({
        ...edge,
        target: "missing-node",
      })),
    };

    expect(() => buildGraph(workflow)).toThrow("Target node not found: missing-node");
  });

  // Test 10: Empty graph
  it("should construct an empty graph for an empty workflow", () => {
    const workflow = {
      ...workshopRegistrationWorkflow,
      nodes: [],
      edges: [],
    };

    const graph = buildGraph(workflow);

    expect(graph.nodeMap.size).toBe(0);
    expect(graph.adjacencyList.size).toBe(0);
    expect(graph.reverseAdjacencyList.size).toBe(0);
    expect(graph.inDegree.size).toBe(0);
  });
});
