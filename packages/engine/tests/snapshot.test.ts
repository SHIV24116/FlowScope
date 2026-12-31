import { describe, expect, it } from "vitest";

import { NODE_TYPES } from "@flowscope/shared";

import { createSnapshot, executeWorkflow, executeWithSnapshot } from "../src/index.js";

import { completeWorkshopWorkflow } from "../src/examples/complete-workshop.js";

describe("Execution Snapshots", () => {
  // Test 1
  it("should capture a successful execution", async () => {
    const snapshot = await executeWithSnapshot("run-001", completeWorkshopWorkflow, { age: 21 });

    expect(snapshot.id).toBe("snapshot-run-001");
    expect(snapshot.executionId).toBe("run-001");
    expect(snapshot.workflowId).toBe(completeWorkshopWorkflow.id);
    expect(snapshot.execution.status).toBe("SUCCESS");
    expect(snapshot.version).toBe(1);
    expect(snapshot.execution.nodeResults).toHaveLength(7);
  });

  // Test 2
  it("should capture failed executions and errors", async () => {
    const workflow = structuredClone(completeWorkshopWorkflow);

    const email = workflow.nodes.find((node) => node.id === "email");

    if (!email || email.type !== NODE_TYPES.MOCK_REQUEST) {
      throw new Error("Email node missing");
    }

    email.config.statusCode = 503;

    const snapshot = await executeWithSnapshot("run-002", workflow, { age: 21 });

    expect(snapshot.execution.status).toBe("FAILED");

    const emailResult = snapshot.execution.nodeResults.find((node) => node.nodeId === "email");

    expect(emailResult).toMatchObject({
      status: "FAILED",
      attempts: 1,
      error: { code: "HTTP_503" },
    });

    expect(emailResult?.attemptHistory).toHaveLength(1);
  });

  // Test 3
  it("should preserve the original workflow configuration", async () => {
    const workflow = structuredClone(completeWorkshopWorkflow);

    const snapshot = await executeWithSnapshot("run-003", workflow);

    workflow.name = "Modified Workflow";
    workflow.nodes.length = 0;

    expect(snapshot.workflow.name).toBe(completeWorkshopWorkflow.name);
    expect(snapshot.workflow.nodes).toHaveLength(7);
  });

  // Test 4
  it("should preserve execution data independently", async () => {
    const execution = await executeWorkflow("run-004", completeWorkshopWorkflow, { age: 21 });

    const snapshot = createSnapshot("snapshot-004", completeWorkshopWorkflow, execution);

    execution.nodeResults.length = 0;
    execution.input.age = 10;

    expect(snapshot.execution.nodeResults).toHaveLength(7);
    expect(snapshot.execution.input.age).toBe(21);
  });

  // Test 5
  it("should reject mismatched workflow IDs", async () => {
    const execution = await executeWorkflow("run-005", completeWorkshopWorkflow);

    execution.workflowId = "different-workflow";

    expect(() => createSnapshot("snapshot-005", completeWorkshopWorkflow, execution)).toThrow(
      "Workflow and execution IDs do not match.",
    );
  });

  // Test 6
  it("should reject incomplete executions", async () => {
    const execution = await executeWorkflow("run-006", completeWorkshopWorkflow);

    execution.status = "RUNNING";

    expect(() => createSnapshot("snapshot-006", completeWorkshopWorkflow, execution)).toThrow(
      "Cannot snapshot an incomplete execution.",
    );
  });
});
