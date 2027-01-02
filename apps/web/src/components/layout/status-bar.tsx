import { useWorkflowStore, visibleWorkflow, visibleSnapshot } from "@/store/workflow-store";

import { cn } from "@/lib/utils";

export default function StatusBar() {
  const workflow = useWorkflowStore(visibleWorkflow);
  const snapshot = useWorkflowStore(visibleSnapshot);
  const isRunning = useWorkflowStore((state) => state.isRunning);
  const error = useWorkflowStore((state) => state.error);

  const status = isRunning ? "RUNNING" : error ? "ERROR" : (snapshot?.execution.status ?? "READY");

  return (
    <footer
      aria-live="polite"
      className="flex min-h-9 shrink-0 items-center justify-between gap-4 border-t border-border bg-surface px-5 py-2 text-xs"
    >
      <div className="flex gap-4 text-muted">
        <span>
          {workflow.nodes.length} {workflow.nodes.length === 1 ? "node" : "nodes"}
        </span>

        <span>
          {workflow.edges.length} {workflow.edges.length === 1 ? "edge" : "edges"}
        </span>
      </div>

      {error && (
        <span className="break-words text-red-300" title={error}>
          {error}
        </span>
      )}

      <div className="flex items-center gap-4">
        {snapshot && <span className="text-muted">{snapshot.execution.durationMs} ms</span>}

        <span
          className={cn(
            "rounded-md bg-white/5 px-2 py-1 text-[11px] font-semibold tracking-wide",
            status === "READY" && "text-muted",
            status === "RUNNING" && "text-running",
            status === "SUCCESS" && "text-success",
            (status === "FAILED" || status === "ERROR") && "text-failure",
          )}
        >
          {status}
        </span>
      </div>
    </footer>
  );
}
