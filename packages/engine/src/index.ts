import { EXECUTION_STATUSES } from "@flowscope/shared";
import type { ExecutionStatus } from "@flowscope/shared";

export function getInitialExecutionStatus(): ExecutionStatus {
  return EXECUTION_STATUSES.PENDING;
}
