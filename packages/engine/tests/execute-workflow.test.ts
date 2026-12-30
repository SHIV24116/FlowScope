import { describe, expect, it } from "vitest";

import { NODE_TYPES, EXECUTION_STATUSES, WORKFLOW_STATUSES } from "@flowscope/shared";

import { buildGraph, createExecutionContext, executeWorkflow } from "../src/index.js";

import { linearWorkflow } from "../src/examples/linear-workflow.js";

describe("Execution Context", () => {
  // Test 1
  it("should initialise every node as pending", () => {
    const graph = buildGraph(linearWorkflow);

    const context = createExecutionContext("execution-001", linearWorkflow, graph, {});

    expect(context.execution.status).toBe(WORKFLOW_STATUSES.PENDING);

    expect(context.nodeResults.size).toBe(4);

    for (const result of context.nodeResults.values()) {
      expect(result.status).toBe(EXECUTION_STATUSES.PENDING);
      expect(result.attempts).toBe(0);
      expect(result.output).toBeNull();
      expect(result.error).toBeNull();
    }
  });
});

describe("Workflow Execution", () => {
  it("should preserve completed execution results after workflow changes", async () => {
    const workflow = structuredClone(linearWorkflow);

    const reservation = workflow.nodes.find((node) => node.id === "reservation");

    if (!reservation || reservation.type !== NODE_TYPES.MOCK_REQUEST) {
      throw new Error("Reservation node not found");
    }

    const result = await executeWorkflow("execution-006", workflow);

    // Modify the original workflow after execution
    reservation.config.response.reserved = false;

    const savedResult = result.nodeResults.find((node) => node.nodeId === "reservation");

    expect(savedResult?.output).toMatchObject({
      reserved: true,
    });
  });

  // Test 2
  it("should execute a valid workflow successfully", async () => {
    const result = await executeWorkflow("execution-002", linearWorkflow);

    expect(result.status).toBe(WORKFLOW_STATUSES.SUCCESS);
    expect(result.nodeResults).toHaveLength(4);

    for (const node of result.nodeResults) {
      expect(node.status).toBe(EXECUTION_STATUSES.SUCCESS);
      expect(node.attempts).toBe(1);
      expect(node.error).toBeNull();
      expect(node.startedAt).not.toBeNull();
      expect(node.completedAt).not.toBeNull();
      expect(node.durationMs).toBeGreaterThanOrEqual(0);
    }

    expect(result.durationMs).toBeGreaterThanOrEqual(0);
  });

  // Test 3
  it("should pass runtime input and outputs between nodes", async () => {
    const result = await executeWorkflow("execution-003", linearWorkflow, {
      name: "Rahul",
      age: 25,
    });

    const trigger = result.nodeResults.find((node) => node.nodeId === "trigger");

    const reservation = result.nodeResults.find((node) => node.nodeId === "reservation");

    const email = result.nodeResults.find((node) => node.nodeId === "email");

    const output = result.nodeResults.find((node) => node.nodeId === "output");

    expect(trigger?.output).toEqual({
      studentId: "STU-101",
      name: "Rahul",
      age: 25,
    });

    expect(reservation?.input).toEqual(trigger?.output);

    expect(email?.input).toEqual({
      reserved: true,
      reservationId: "RES-001",
    });

    expect(output?.output).toEqual({
      message: "Registration completed successfully.",
      data: { emailSent: true },
    });
  });

  // Test 4
  it("should record failures and block dependent nodes", async () => {
    const workflow = structuredClone(linearWorkflow);

    const email = workflow.nodes.find((node) => node.id === "email");

    if (!email || email.type !== NODE_TYPES.MOCK_REQUEST) {
      throw new Error("Email mock node not found");
    }

    email.config.statusCode = 503;

    const result = await executeWorkflow("execution-004", workflow);

    expect(result.status).toBe(WORKFLOW_STATUSES.FAILED);

    const reservationResult = result.nodeResults.find((node) => node.nodeId === "reservation");

    const emailResult = result.nodeResults.find((node) => node.nodeId === "email");

    const outputResult = result.nodeResults.find((node) => node.nodeId === "output");

    expect(reservationResult?.status).toBe(EXECUTION_STATUSES.SUCCESS);

    expect(emailResult?.status).toBe(EXECUTION_STATUSES.FAILED);
    expect(emailResult?.error?.code).toBe("HTTP_503");
    expect(emailResult?.attempts).toBe(1);

    expect(outputResult?.status).toBe(EXECUTION_STATUSES.BLOCKED);
    expect(outputResult?.attempts).toBe(0);
    expect(outputResult?.startedAt).toBeNull();
  });

  // Test 5
  it("should reject an invalid workflow before execution", async () => {
    const workflow = {
      ...linearWorkflow,
      nodes: [],
      edges: [],
    };

    await expect(executeWorkflow("execution-005", workflow)).rejects.toThrow(
      "Workflow must contain at least one node.",
    );
  });
});
