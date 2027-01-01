import { EXECUTION_STATUSES, type ExecutionSnapshot } from "@flowscope/shared";
import { isDraft } from "./workflow-storage";

const key = "flowscope-executions-v1";
export const MAX_EXECUTIONS = 30;

function validSnapshot(run: ExecutionSnapshot) {
  if (
    run?.version !== 1 ||
    typeof run.id !== "string" ||
    !run.id ||
    typeof run.executionId !== "string" ||
    !run.executionId ||
    typeof run.createdAt !== "string" ||
    !Number.isFinite(Date.parse(run.createdAt)) ||
    !isDraft(run.workflow) ||
    run.workflow.id !== run.workflowId ||
    run.execution?.id !== run.executionId ||
    run.execution.workflowId !== run.workflowId ||
    !["SUCCESS", "FAILED"].includes(run.execution.status) ||
    (run.replayOf !== undefined && typeof run.replayOf !== "string")
  )
    return false;
  const results = run.execution.nodeResults;
  const ids = new Set(run.workflow.nodes.map((n) => n.id));
  return (
    Array.isArray(results) &&
    results.length === ids.size &&
    results.every(
      (r) =>
        ids.delete(r?.nodeId) &&
        Object.values(EXECUTION_STATUSES).includes(r.status) &&
        Number.isInteger(r.attempts) &&
        (r.durationMs === null || typeof r.durationMs === "number") &&
        (!r.error || (typeof r.error.message === "string" && typeof r.error.code === "string")),
    ) &&
    (run.execution.durationMs === null || typeof run.execution.durationMs === "number")
  );
}

export function loadExecutions(): ExecutionSnapshot[] {
  const raw = localStorage.getItem(key);
  if (raw === null) return [];
  const runs: ExecutionSnapshot[] = JSON.parse(raw);
  if (
    !Array.isArray(runs) ||
    !runs.every(validSnapshot) ||
    new Set(runs.map((run) => run.id)).size !== runs.length
  )
    throw new Error("Invalid execution history");
  return runs.slice(0, MAX_EXECUTIONS);
}

export function saveExecutions(runs: ExecutionSnapshot[]) {
  localStorage.setItem(key, JSON.stringify(runs.slice(0, MAX_EXECUTIONS)));
}
