import { EDGE_BRANCHES } from "@flowscope/shared";

import type { ConditionNode } from "@flowscope/shared";

import type { NodeExecutor } from "./executor.types.js";

import { evaluateCondition } from "./evaluate-condition.js";

export const executeCondition: NodeExecutor<ConditionNode> = async ({ node, input }) => {
  try {
    const conditionMet = evaluateCondition(input, node.config);

    return {
      success: true,
      output: input,
      branch: conditionMet ? EDGE_BRANCHES.TRUE : EDGE_BRANCHES.FALSE,
    };
  } catch (error) {
    return {
      success: false,
      error: {
        code: "CONDITION_EVALUATION_ERROR",
        message: error instanceof Error ? error.message : "Condition evaluation failed.",
      },
    };
  }
};
