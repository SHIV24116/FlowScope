import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NODE_TYPES } from "@flowscope/shared";

import type { MockRequestConfig, WorkflowExecution } from "@flowscope/shared";

import { executeWorkflow } from "../src/index.js";

import { completeWorkshopWorkflow } from "../src/examples/complete-workshop.js";

const retryPolicy = {
  maxAttempts: 3,
  initialDelayMs: 100,
  backoffMultiplier: 2,
  maxDelayMs: 5000,
};

// Retrieve an individual node result.
function getNodeResult(result: WorkflowExecution, nodeId: string) {
  const node = result.nodeResults.find((entry) => entry.nodeId === nodeId);

  if (!node) {
    throw new Error(`Missing node result: ${nodeId}`);
  }

  return node;
}

// Execute workflow using virtual time.
async function runWorkflow(config: Partial<MockRequestConfig>) {
  const workflow = structuredClone(completeWorkshopWorkflow);

  const email = workflow.nodes.find((node) => node.id === "email");

  if (!email || email.type !== NODE_TYPES.MOCK_REQUEST) {
    throw new Error("Email node missing");
  }

  Object.assign(email.config, config);

  const execution = executeWorkflow("retry-test", workflow, {
    age: 21,
  });

  await vi.advanceTimersByTimeAsync(5000);

  return execution;
}

describe("Retry Execution", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Test 1
  it("should recover after temporary failures", async () => {
    const result = await runWorkflow({
      retryPolicy,
      failureSimulation: {
        failFirstAttempts: 2,
        failureStatusCode: 503,
        latencyMs: 50,
      },
    });

    const email = getNodeResult(result, "email");

    expect(result.status).toBe("SUCCESS");

    expect(email).toMatchObject({
      status: "SUCCESS",
      attempts: 3,
      error: null,
      durationMs: 450,
    });

    expect(email.attemptHistory).toMatchObject([
      { attemptNumber: 1, status: "FAILED", error: { code: "HTTP_503" } },
      { attemptNumber: 2, status: "FAILED", error: { code: "HTTP_503" } },
      { attemptNumber: 3, status: "SUCCESS", error: null },
    ]);

    expect(getNodeResult(result, "reservation").attempts).toBe(1);
    expect(getNodeResult(result, "success").status).toBe("SUCCESS");
  });

  // Test 2
  it("should fail after exhausting retries", async () => {
    const result = await runWorkflow({
      retryPolicy,
      failureSimulation: {
        failFirstAttempts: 5,
        failureStatusCode: 503,
        latencyMs: 0,
      },
    });

    const email = getNodeResult(result, "email");

    expect(result.status).toBe("FAILED");

    expect(email).toMatchObject({
      status: "FAILED",
      attempts: 3,
      error: { code: "HTTP_503" },
      durationMs: 300,
    });

    expect(email.attemptHistory).toHaveLength(3);

    expect(getNodeResult(result, "success")).toMatchObject({
      status: "BLOCKED",
      attempts: 0,
      attemptHistory: [],
    });
  });

  // Test 3
  it("should avoid retrying permanent failures", async () => {
    const result = await runWorkflow({
      retryPolicy,
      failureSimulation: {
        failFirstAttempts: 5,
        failureStatusCode: 404,
        latencyMs: 0,
      },
    });

    expect(getNodeResult(result, "email")).toMatchObject({
      status: "FAILED",
      attempts: 1,
      error: { code: "HTTP_404" },
    });
  });

  // Test 4
  it("should retry timed-out requests", async () => {
    const result = await runWorkflow({
      retryPolicy,
      timeoutMs: 100,
      failureSimulation: {
        failFirstAttempts: 0,
        failureStatusCode: 503,
        latencyMs: 500,
      },
    });

    const email = getNodeResult(result, "email");

    expect(email).toMatchObject({
      status: "FAILED",
      attempts: 3,
      error: { code: "REQUEST_TIMEOUT" },
      durationMs: 600,
    });

    expect(email.attemptHistory).toHaveLength(3);
  });

  // Test 5
  it("should fail immediately without a retry policy", async () => {
    const result = await runWorkflow({
      failureSimulation: {
        failFirstAttempts: 2,
        failureStatusCode: 503,
        latencyMs: 0,
      },
    });

    expect(getNodeResult(result, "email")).toMatchObject({
      status: "FAILED",
      attempts: 1,
      error: { code: "HTTP_503" },
    });
  });

  // Test 6
  it("should stop after the first successful attempt", async () => {
    const result = await runWorkflow({
      retryPolicy,
      timeoutMs: 500,
      failureSimulation: {
        failFirstAttempts: 0,
        failureStatusCode: 503,
        latencyMs: 500,
      },
    });

    const email = getNodeResult(result, "email");

    expect(result.status).toBe("SUCCESS");

    expect(email).toMatchObject({
      status: "SUCCESS",
      attempts: 1,
      durationMs: 500,
    });

    expect(email.attemptHistory).toHaveLength(1);

    expect(getNodeResult(result, "waitlist")).toMatchObject({
      status: "SKIPPED",
      attempts: 0,
      attemptHistory: [],
    });
  });
});
