import { describe, expect, it } from "vitest";

import { NODE_TYPES } from "@flowscope/shared";

import type { TransformNode } from "@flowscope/shared";

import { executeTransform } from "../src/index.js";

const transformNode: TransformNode = {
  id: "transform",
  type: NODE_TYPES.TRANSFORM,
  label: "Transform Data",
  position: { x: 0, y: 0 },
  config: {
    mapping: {
      studentName: "name",
      studentAge: "age",
    },
  },
};

describe("Transform Executor", () => {
  // Test 1
  it("should rename and select input fields", async () => {
    const result = await executeTransform({
      node: transformNode,
      input: {
        name: "Shivendra",
        age: 21,
        email: "shivendra@example.com",
      },
    });

    expect(result).toEqual({
      success: true,
      output: {
        studentName: "Shivendra",
        studentAge: 21,
      },
      branch: "ALWAYS",
    });
  });

  // Test 2
  it("should reject missing source fields", async () => {
    const result = await executeTransform({
      node: transformNode,
      input: {
        name: "Shivendra",
      },
    });

    expect(result).toMatchObject({
      success: false,
      error: {
        code: "MISSING_SOURCE_FIELD",
      },
    });
  });

  // Test 3
  it("should reject empty mappings", async () => {
    const node = structuredClone(transformNode);

    node.config.mapping = {};

    const result = await executeTransform({
      node,
      input: { name: "Shivendra" },
    });

    expect(result).toMatchObject({
      success: false,
      error: {
        code: "EMPTY_MAPPING",
      },
    });
  });
});
