import { EDGE_BRANCHES } from "@flowscope/shared";

import type { OutputNode } from "@flowscope/shared";

import type { NodeExecutor } from "./executor.types.js";

export const executeOutput: NodeExecutor<OutputNode> = async ({ node, input }) => {
  return {
    success: true,
    output: {
      message: node.config.message,
      data: input,
    },
    branch: EDGE_BRANCHES.ALWAYS,
  };
};
