import { describe, expect, it } from "vitest";

import { NODE_TYPES } from "@flowscope/shared";

import { validateWorkflow } from "../src/index.js";

import { completeWorkshopWorkflow } from "../src/examples/complete-workshop.js";

function createTestWorkflow() {
  const workflow = structuredClone(completeWorkshopWorkflow);

  const email = workflow.nodes.find((node) => node.id === "email");

  if (!email || email.type !== NODE_TYPES.MOCK_REQUEST) {
    throw new Error("Email node missing");
  }

  return { workflow, email };
}

describe("Request Configuration Validation", () => {
  // Test 1
  it("should reject invalid retry policies", () => {
    const { workflow, email } = createTestWorkflow();

    email.config.retryPolicy = {
      maxAttempts: 0,
      initialDelayMs: 100,
      backoffMultiplier: 2,
      maxDelayMs: 5000,
    };

    const result = validateWorkflow(workflow);

    expect(result.isValid).toBe(false);

    expect(result.errors).toContainEqual(
      expect.objectContaining({
        code: "INVALID_RETRY_POLICY",
        nodeId: "email",
      }),
    );
  });

  // Test 2
  it("should reject invalid failure simulations", () => {
    const { workflow, email } = createTestWorkflow();

    email.config.failureSimulation = {
      failFirstAttempts: -1,
      failureStatusCode: 200,
      latencyMs: -100,
    };

    const result = validateWorkflow(workflow);

    expect(result.isValid).toBe(false);

    expect(result.errors).toContainEqual(
      expect.objectContaining({
        code: "INVALID_FAILURE_SIMULATION",
        nodeId: "email",
      }),
    );
  });

  // Test 3
  it("should reject invalid request timeouts", () => {
    const { workflow, email } = createTestWorkflow();

    email.config.timeoutMs = 0;

    const result = validateWorkflow(workflow);

    expect(result.isValid).toBe(false);

    expect(result.errors).toContainEqual(
      expect.objectContaining({
        code: "INVALID_TIMEOUT",
        nodeId: "email",
      }),
    );
  });
});
