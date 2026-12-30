import { EDGE_BRANCHES } from "@flowscope/shared";

import type { JsonValue, TransformNode } from "@flowscope/shared";

import type { NodeExecutor } from "./executor.types.js";

export const executeTransform: NodeExecutor<TransformNode> = async ({ node, input }) => {
  const { mapping } = node.config;

  const entries = Object.entries(mapping);

  // Validate mapping configuration
  if (entries.length === 0) {
    return {
      success: false,
      error: {
        code: "EMPTY_MAPPING",
        message: "Transform node requires at least one field mapping.",
      },
    };
  }

  const outputEntries: [string, JsonValue][] = [];

  // Process each field mapping
  for (const [destination, source] of entries) {
    const value = input[source];

    if (!Object.hasOwn(input, source) || value === undefined) {
      return {
        success: false,
        error: {
          code: "MISSING_SOURCE_FIELD",
          message: `Source field "${source}" does not exist in input.`,
        },
      };
    }

    outputEntries.push([destination, value]);
  }

  // Construct the transformed object
  return {
    success: true,
    output: Object.fromEntries(outputEntries),
    branch: EDGE_BRANCHES.ALWAYS,
  };
};
