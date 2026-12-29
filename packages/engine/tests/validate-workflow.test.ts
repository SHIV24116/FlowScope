import { describe, expect, it } from "vitest";

import { EDGE_BRANCHES, NODE_TYPES, VALIDATION_CODES } from "@flowscope/shared";

import type { Workflow } from "@flowscope/shared";

import { validateWorkflow } from "../src/validation/validate-workflow.js";

import { workshopRegistrationWorkflow } from "../src/examples/workshop-registration.js";

// Create an independent workflow for every test
function createWorkflow(): Workflow {
  return structuredClone(workshopRegistrationWorkflow);
}

// Return only the validation error codes
function getErrorCodes(workflow: Workflow) {
  return validateWorkflow(workflow).errors.map((error) => error.code);
}

describe("validateWorkflow", () => {
  // Test 1
  it("should accept a valid workflow", () => {
    const result = validateWorkflow(createWorkflow());

    expect(result.isValid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  // Test 2
  it("should reject an empty workflow", () => {
    const workflow = createWorkflow();

    workflow.nodes = [];
    workflow.edges = [];

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.EMPTY_WORKFLOW);
  });

  // Test 3
  it("should detect duplicate node IDs", () => {
    const workflow = createWorkflow();

    workflow.nodes.push(...workflow.nodes);

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.DUPLICATE_NODE_ID);
  });

  // Test 4
  it("should detect duplicate edge IDs", () => {
    const workflow = createWorkflow();

    workflow.edges.push({
      id: "edge-1",
      source: "trigger",
      target: "reservation",
      branch: EDGE_BRANCHES.ALWAYS,
    });

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.DUPLICATE_EDGE_ID);
  });

  // Test 5
  it("should detect duplicate connections", () => {
    const workflow = createWorkflow();

    workflow.edges.push({
      id: "edge-6",
      source: "trigger",
      target: "eligibility",
      branch: EDGE_BRANCHES.ALWAYS,
    });

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.DUPLICATE_EDGE);
  });

  // Test 6
  it("should detect a missing source node", () => {
    const workflow = createWorkflow();

    workflow.edges.push({
      id: "edge-6",
      source: "missing",
      target: "email",
      branch: EDGE_BRANCHES.ALWAYS,
    });

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.INVALID_SOURCE);
  });

  // Test 7
  it("should detect a missing target node", () => {
    const workflow = createWorkflow();

    workflow.edges.push({
      id: "edge-6",
      source: "email",
      target: "missing",
      branch: EDGE_BRANCHES.ALWAYS,
    });

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.INVALID_TARGET);
  });

  // Test 8
  it("should detect self-loops", () => {
    const workflow = createWorkflow();

    workflow.edges.push({
      id: "edge-6",
      source: "email",
      target: "email",
      branch: EDGE_BRANCHES.ALWAYS,
    });

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.SELF_LOOP);
  });

  // Test 9
  it("should detect a missing trigger", () => {
    const workflow = createWorkflow();

    workflow.nodes = workflow.nodes.filter((node) => node.id !== "trigger");

    workflow.edges = workflow.edges.filter((edge) => edge.source !== "trigger");

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.MISSING_TRIGGER);
  });

  // Test 10
  it("should detect multiple triggers", () => {
    const workflow = createWorkflow();

    workflow.nodes.push({
      id: "trigger-2",
      type: NODE_TYPES.MANUAL_TRIGGER,
      label: "Second Trigger",
      position: { x: 0, y: 0 },
      config: { input: {} },
    });

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.MULTIPLE_TRIGGERS);
  });

  // Test 11
  it("should reject incoming connections to a trigger", () => {
    const workflow = createWorkflow();

    workflow.edges.push({
      id: "edge-6",
      source: "email",
      target: "trigger",
      branch: EDGE_BRANCHES.ALWAYS,
    });

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.INVALID_TRIGGER);
  });

  // Test 12
  it("should detect a missing output node", () => {
    const workflow = createWorkflow();

    workflow.nodes = workflow.nodes.filter((node) => node.type !== NODE_TYPES.OUTPUT);

    workflow.edges = workflow.edges.filter(
      (edge) => edge.target !== "success" && edge.target !== "waitlist",
    );

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.MISSING_OUTPUT);
  });

  // Test 13
  it("should reject outgoing connections from an output", () => {
    const workflow = createWorkflow();

    workflow.edges.push({
      id: "edge-6",
      source: "success",
      target: "waitlist",
      branch: EDGE_BRANCHES.ALWAYS,
    });

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.INVALID_OUTPUT);
  });

  // Test 14
  it("should detect missing outgoing connections", () => {
    const workflow = createWorkflow();

    workflow.edges = workflow.edges.filter((edge) => edge.source !== "email");

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.MISSING_CONNECTION);
  });

  // Test 15
  it("should reject invalid condition branches", () => {
    const workflow = createWorkflow();

    workflow.edges = workflow.edges.filter((edge) => edge.branch !== EDGE_BRANCHES.FALSE);

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.INVALID_BRANCH);
  });

  // Test 16
  it("should detect unreachable nodes", () => {
    const workflow = createWorkflow();

    workflow.edges = workflow.edges.filter((edge) => edge.id !== "edge-4");

    expect(getErrorCodes(workflow)).toContain(VALIDATION_CODES.UNREACHABLE_NODE);
  });

  // Test 17
  it("should detect circular dependencies", () => {
    const workflow = createWorkflow();

    workflow.edges.push({
      id: "edge-6",
      source: "email",
      target: "reservation",
      branch: EDGE_BRANCHES.ALWAYS,
    });

    const result = validateWorkflow(workflow);

    expect(result.isValid).toBe(false);

    expect(result.errors.map((error) => error.code)).toContain(VALIDATION_CODES.CYCLE_DETECTED);
  });
});
