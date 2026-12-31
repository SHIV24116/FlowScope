import { describe, expect, it, vi } from "vitest";

import { NODE_TYPES } from "@flowscope/shared";

import type { ExecutionSnapshot } from "@flowscope/shared";

import { executeWithSnapshot, replayWorkflow } from "../src/index.js";
import * as execution from "../src/execution/execute-with-retry.js";

import { completeWorkshopWorkflow } from "../src/examples/complete-workshop.js";

// Corrected email configuration.
const correctedConfig = {
  statusCode: 200,
  response: {
    emailSent: true,
    messageId: "MSG-002",
  },
};

// Create a failed workflow execution.
async function createFailedSnapshot() {
  const workflow = structuredClone(completeWorkshopWorkflow);

  const email = workflow.nodes.find((node) => node.id === "email");

  if (!email || email.type !== NODE_TYPES.MOCK_REQUEST) {
    throw new Error("Email node missing");
  }

  email.config.statusCode = 503;

  return executeWithSnapshot("original", workflow, { age: 21 });
}

// Retrieve an individual node result.
function getNode(snapshot: ExecutionSnapshot, nodeId: string) {
  const node = snapshot.execution.nodeResults.find((result) => result.nodeId === nodeId);

  if (!node) {
    throw new Error(`Missing node: ${nodeId}`);
  }

  return node;
}

describe("Workflow Replay", () => {
  it("executes only the failed email and its downstream output", async () => {
    const original = await createFailedSnapshot();
    const execute = vi.spyOn(execution, "executeWithRetry");

    try {
      const replay = await replayWorkflow("replay-calls", original, "email", correctedConfig);
      expect(execute.mock.calls.map(([node]) => node.id)).toEqual(["email", "success"]);
      expect(getNode(replay, "email").input).toEqual(getNode(original, "transform").output);
      expect(getNode(replay, "waitlist")).toMatchObject({ status: "SKIPPED", reused: true });
    } finally {
      execute.mockRestore();
    }
  });

  it("rejects incomplete snapshots before repeating a successful request", async () => {
    const original = await createFailedSnapshot();
    original.execution.nodeResults = original.execution.nodeResults.filter(
      (result) => result.nodeId !== "reservation",
    );

    await expect(
      replayWorkflow("replay-incomplete", original, "email", correctedConfig),
    ).rejects.toThrow("Snapshot results do not match the workflow nodes.");
  });

  // Test 1
  it("should recover a failed workflow", async () => {
    const original = await createFailedSnapshot();

    const replay = await replayWorkflow("replay-001", original, "email", correctedConfig);

    expect(original.execution.status).toBe("FAILED");
    expect(replay.execution.status).toBe("SUCCESS");

    expect(getNode(replay, "email")).toMatchObject({
      status: "SUCCESS",
      attempts: 1,
      error: null,
      output: {
        emailSent: true,
        messageId: "MSG-002",
      },
    });

    expect(getNode(replay, "success").status).toBe("SUCCESS");
  });

  // Test 2
  it("should reuse successful upstream nodes", async () => {
    const original = await createFailedSnapshot();

    const replay = await replayWorkflow("replay-002", original, "email", correctedConfig);

    const upstreamNodes = ["trigger", "eligibility", "reservation", "transform"];

    for (const nodeId of upstreamNodes) {
      const previous = getNode(original, nodeId);
      const current = getNode(replay, nodeId);

      expect(current.reused).toBe(true);
      expect(current.output).toEqual(previous.output);
      expect(current.startedAt).toBe(previous.startedAt);
      expect(current.attemptHistory).toEqual(previous.attemptHistory);
    }

    expect(getNode(replay, "email").reused).not.toBe(true);
  });

  // Test 3
  it("should preserve the original snapshot", async () => {
    const original = await createFailedSnapshot();

    const savedCopy = structuredClone(original);

    await replayWorkflow("replay-003", original, "email", correctedConfig);

    expect(original).toEqual(savedCopy);
  });

  // Test 4
  it("should maintain replay lineage", async () => {
    const original = await createFailedSnapshot();

    const replay = await replayWorkflow("replay-004", original, "email", correctedConfig);

    expect(replay.replayOf).toBe(original.id);
    expect(replay.id).not.toBe(original.id);
    expect(replay.executionId).toBe("replay-004");

    expect(getNode(replay, "waitlist")).toMatchObject({
      status: "SKIPPED",
      attempts: 0,
    });
  });

  // Test 5
  it("should reject successful executions", async () => {
    const successful = await executeWithSnapshot("successful", completeWorkshopWorkflow, {
      age: 21,
    });

    await expect(
      replayWorkflow("replay-005", successful, "email", correctedConfig),
    ).rejects.toThrow("Only failed executions can be replayed.");
  });

  // Test 6
  it("should reject replaying an unrelated node", async () => {
    const original = await createFailedSnapshot();

    await expect(
      replayWorkflow("replay-006", original, "reservation", correctedConfig),
    ).rejects.toThrow("Selected node is not the failed node.");
  });

  // Test 7
  it("should handle a replay that fails again", async () => {
    const original = await createFailedSnapshot();

    const replay = await replayWorkflow("replay-007", original, "email", {
      statusCode: 500,
      response: {},
    });

    expect(replay.execution.status).toBe("FAILED");

    expect(getNode(replay, "email")).toMatchObject({
      status: "FAILED",
      error: { code: "HTTP_500" },
    });

    expect(getNode(replay, "success")).toMatchObject({
      status: "BLOCKED",
      attempts: 0,
    });

    expect(getNode(replay, "reservation").reused).toBe(true);
  });
});
