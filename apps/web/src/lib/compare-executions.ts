import type { ExecutionSnapshot } from "@flowscope/shared";

export function compareExecutions(original: ExecutionSnapshot, replay: ExecutionSnapshot) {
  if (replay.replayOf !== original.id || replay.workflowId !== original.workflowId)
    throw new Error("These executions are not a replay pair.");
  const previous = new Map(original.execution.nodeResults.map((result) => [result.nodeId, result]));
  const nodes = new Map(replay.workflow.nodes.map((node) => [node.id, node]));
  return replay.execution.nodeResults.map((after) => {
    const before = previous.get(after.nodeId);
    return {
      label: nodes.get(after.nodeId)?.label ?? after.nodeId,
      before,
      after,
      outputChanged: JSON.stringify(before?.output) !== JSON.stringify(after.output),
    };
  });
}
