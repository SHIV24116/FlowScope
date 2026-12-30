import { describe, expect, it } from "vitest";

import { NODE_TYPES } from "@flowscope/shared";

import type { ManualTriggerNode, MockRequestNode, OutputNode } from "@flowscope/shared";

import { executeManualTrigger, executeMockRequest, executeOutput } from "../src/index.js";

// Sample trigger node
const triggerNode: ManualTriggerNode = {
  id: "trigger",
  type: NODE_TYPES.MANUAL_TRIGGER,
  label: "Test Trigger",
  position: { x: 0, y: 0 },
  config: {
    input: {
      name: "Shivendra",
      age: 21,
    },
  },
};

// Sample mock request node
const mockNode: MockRequestNode = {
  id: "request",
  type: NODE_TYPES.MOCK_REQUEST,
  label: "Test Request",
  position: { x: 0, y: 0 },
  config: {
    statusCode: 200,
    response: {
      reserved: true,
    },
  },
};

// Sample output node
const outputNode: OutputNode = {
  id: "output",
  type: NODE_TYPES.OUTPUT,
  label: "Test Output",
  position: { x: 0, y: 0 },
  config: {
    message: "Execution completed",
  },
};

describe("Manual Trigger Executor", () => {
  // Test 1
  it("should return default input", async () => {
    const result = await executeManualTrigger({
      node: triggerNode,
      input: {},
    });

    expect(result).toEqual({
      success: true,
      output: {
        name: "Shivendra",
        age: 21,
      },
      branch: "ALWAYS",
    });
  });

  // Test 2
  it("should override default input with runtime input", async () => {
    const result = await executeManualTrigger({
      node: triggerNode,
      input: { age: 25 },
    });

    expect(result).toMatchObject({
      success: true,
      output: {
        name: "Shivendra",
        age: 25,
      },
    });
  });

  // Test 3
  it("should preserve the original trigger configuration", async () => {
    await executeManualTrigger({
      node: triggerNode,
      input: { name: "Rahul" },
    });

    expect(triggerNode.config.input.name).toBe("Shivendra");
  });
});

describe("Mock Request Executor", () => {
  // Test 4
  it("should return a successful response for HTTP 200", async () => {
    const result = await executeMockRequest({
      node: mockNode,
      input: {},
    });

    expect(result).toEqual({
      success: true,
      output: { reserved: true },
      branch: "ALWAYS",
    });
  });

  // Test 5
  it("should handle HTTP 404", async () => {
    const node = structuredClone(mockNode);

    node.config.statusCode = 404;

    const result = await executeMockRequest({
      node,
      input: {},
    });

    expect(result).toMatchObject({
      success: false,
      error: { code: "HTTP_404" },
    });
  });

  // Test 6
  it("should handle HTTP 503", async () => {
    const node = structuredClone(mockNode);

    node.config.statusCode = 503;

    const result = await executeMockRequest({
      node,
      input: {},
    });

    expect(result).toMatchObject({
      success: false,
      error: { code: "HTTP_503" },
    });
  });

  // Test 7
  it("should reject an invalid HTTP status code", async () => {
    const node = structuredClone(mockNode);

    node.config.statusCode = 999;

    const result = await executeMockRequest({
      node,
      input: {},
    });

    expect(result).toMatchObject({
      success: false,
      error: { code: "INVALID_STATUS_CODE" },
    });
  });
});

describe("Output Executor", () => {
  // Test 8
  it("should return the configured message and incoming data", async () => {
    const result = await executeOutput({
      node: outputNode,
      input: { reserved: true },
    });

    expect(result).toEqual({
      success: true,
      output: {
        message: "Execution completed",
        data: { reserved: true },
      },
      branch: "ALWAYS",
    });
  });
});
