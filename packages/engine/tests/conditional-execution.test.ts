import { describe, expect, it } from "vitest";

import { NODE_TYPES } from "@flowscope/shared";

import type { WorkflowExecution } from "@flowscope/shared";

import { executeWorkflow } from "../src/index.js";

import { completeWorkshopWorkflow } from "../src/examples/complete-workshop.js";

// Retrieve an individual node result
function getNodeResult(result: WorkflowExecution, nodeId: string) {
  const node = result.nodeResults.find((entry) => entry.nodeId === nodeId);

  if (!node) {
    throw new Error(`Missing execution result: ${nodeId}`);
  }

  return node;
}

describe("Conditional Workflow Execution", () => {
  // Test 1
  it("should execute the eligible student branch", async () => {
    const result = await executeWorkflow("test-eligible", completeWorkshopWorkflow, { age: 21 });

    expect(result.status).toBe("SUCCESS");

    expect(getNodeResult(result, "reservation").status).toBe("SUCCESS");

    expect(getNodeResult(result, "email").status).toBe("SUCCESS");

    expect(getNodeResult(result, "success").status).toBe("SUCCESS");

    expect(getNodeResult(result, "waitlist")).toMatchObject({
      status: "SKIPPED",
      attempts: 0,
    });
  });

  // Test 2
  it("should skip the entire inactive branch", async () => {
    const result = await executeWorkflow("test-ineligible", completeWorkshopWorkflow, { age: 16 });

    expect(result.status).toBe("SUCCESS");

    expect(getNodeResult(result, "waitlist").status).toBe("SUCCESS");

    const skippedNodes = ["reservation", "transform", "email", "success"];

    for (const nodeId of skippedNodes) {
      expect(getNodeResult(result, nodeId)).toMatchObject({
        status: "SKIPPED",
        attempts: 0,
        startedAt: null,
      });
    }
  });

  // Test 3
  it("should pass transformed data to the email node", async () => {
    const result = await executeWorkflow("test-transform", completeWorkshopWorkflow, { age: 18 });

    const transform = getNodeResult(result, "transform");
    const email = getNodeResult(result, "email");

    expect(transform.output).toEqual({
      bookingId: "RES-001",
      seat: 42,
      confirmed: true,
    });

    expect(email.input).toEqual(transform.output);
  });

  // Test 4
  it("should block dependent nodes after a transform failure", async () => {
    const workflow = structuredClone(completeWorkshopWorkflow);

    const transform = workflow.nodes.find((node) => node.id === "transform");

    if (!transform || transform.type !== NODE_TYPES.TRANSFORM) {
      throw new Error("Transform node missing");
    }

    transform.config.mapping.bookingId = "missingField";

    const result = await executeWorkflow("test-transform-failure", workflow, { age: 21 });

    expect(result.status).toBe("FAILED");

    expect(getNodeResult(result, "transform")).toMatchObject({
      status: "FAILED",
      error: { code: "MISSING_SOURCE_FIELD" },
    });

    expect(getNodeResult(result, "email").status).toBe("BLOCKED");

    expect(getNodeResult(result, "success").status).toBe("BLOCKED");

    expect(getNodeResult(result, "waitlist").status).toBe("SKIPPED");
  });

  // Test 5
  it("should block both branches when condition evaluation fails", async () => {
    const result = await executeWorkflow("test-condition-failure", completeWorkshopWorkflow, {
      age: "twenty",
    });

    expect(result.status).toBe("FAILED");

    expect(getNodeResult(result, "eligibility")).toMatchObject({
      status: "FAILED",
      error: { code: "CONDITION_EVALUATION_ERROR" },
    });

    const blockedNodes = ["reservation", "transform", "email", "success", "waitlist"];

    for (const nodeId of blockedNodes) {
      expect(getNodeResult(result, nodeId)).toMatchObject({
        status: "BLOCKED",
        attempts: 0,
      });
    }
  });
});
