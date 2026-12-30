import { EDGE_BRANCHES } from "@flowscope/shared";

import type { ManualTriggerNode } from "@flowscope/shared";

import type { NodeExecutor } from "./executor.types.js";

export const executeManualTrigger: NodeExecutor<ManualTriggerNode> = async ({ node, input }) => {
  const output = { ...node.config.input, ...input }; //The spread operator merges both objects. When duplicate keys exist, the later value takes precedence.
  return {
    success: true,
    output,
    branch: EDGE_BRANCHES.ALWAYS,
  };
};
//// this function handles only the execution logic. The click event will be handled separately by our frontend.
