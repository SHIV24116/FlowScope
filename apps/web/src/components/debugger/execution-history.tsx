import { History, Trash2 } from "lucide-react";
import { useWorkflowStore } from "@/store/workflow-store";
import ExecutionCard from "./execution-card";
import { MAX_EXECUTIONS } from "@/lib/execution-storage";

export default function ExecutionHistory() {
  const { executions, workflow, clearHistory, isRunning, historyLoaded } = useWorkflowStore();
  const runs = executions.filter((run) => run.workflowId === workflow.id);
  return (
    <aside className="run-list flex w-64 shrink-0 flex-col border-r border-border bg-surface">
      <div className="p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <History size={17} className="text-violet-400" />
          Execution history <span className="ml-auto text-muted">{runs.length}</span>
        </h2>
        <p className="mt-2 text-xs leading-5 text-muted">
          Showing this workflow from the last {MAX_EXECUTIONS} runs in this browser.
        </p>
      </div>
      <div className="run-options flex-1 space-y-2 overflow-y-auto px-3 pb-3">
        {runs.map((run) => (
          <ExecutionCard key={run.id} run={run} />
        ))}
        {!runs.length && (
          <p className="p-3 text-sm text-muted">
            No runs yet. Return to the editor and run this workflow to record a snapshot.
          </p>
        )}
      </div>
      {runs.length > 0 && (
        <button
          className="toolbar-action m-3 justify-center"
          disabled={isRunning || !historyLoaded}
          onClick={() => {
            if (
              window.confirm(
                "Clear all execution history for this workflow? This cannot be undone.",
              )
            )
              clearHistory();
          }}
        >
          <Trash2 size={14} />
          Clear history
        </button>
      )}
    </aside>
  );
}
