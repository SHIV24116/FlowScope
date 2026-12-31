export const EXECUTION_STATUSES = {
  PENDING: "PENDING",
  RUNNING: "RUNNING",
  SUCCESS: "SUCCESS",
  FAILED: "FAILED",
  SKIPPED: "SKIPPED",
  BLOCKED: "BLOCKED",
} as const;

export type ExecutionStatus = (typeof EXECUTION_STATUSES)[keyof typeof EXECUTION_STATUSES];

export * from "./constants/node-types.js";
export type * from "./types/node.js";

export * from "./constants/edge-branches.js";
export type * from "./types/edge.js";

export type * from "./types/workflow.js";

export * from "./constants/validation-codes.js";
export type * from "./types/validation.js";

export * from "./constants/workflow-statuses.js";

export type * from "./types/execution.js";

export type * from "./types/retry.js";

// Day 7

export type * from "./types/snapshot.js";
