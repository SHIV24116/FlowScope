import { Workflow, Play, LoaderCircle, ChevronRight, History, ArrowLeft } from "lucide-react";

import { useWorkflowStore } from "@/store/workflow-store";
import ExecutionComparison from "@/components/debugger/execution-comparison";
import WorkflowManager from "./workflow-manager";

export default function Toolbar() {
  const isRunning = useWorkflowStore((state) => state.isRunning);
  const { historyOpen, toggleHistory, workflow, viewedRun } = useWorkflowStore();
  const runWorkflow = useWorkflowStore((state) => state.runWorkflow);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-5">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-primary p-2">
            <Workflow size={20} className="text-white" />
          </div>

          <span className="text-lg font-bold tracking-tight">FlowScope</span>
        </div>

        <ChevronRight size={16} className="text-muted" />

        {historyOpen ? (
          <>
            <span className="truncate text-sm">{viewedRun?.workflow.name ?? workflow.name}</span>
            <span className="shrink-0 rounded-md bg-violet-500/15 px-2 py-1 text-xs text-violet-300">
              Read only
            </span>
          </>
        ) : (
          <WorkflowManager />
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <ExecutionComparison />
        <button className="toolbar-action" disabled={isRunning} onClick={toggleHistory}>
          {historyOpen ? (
            <>
              <ArrowLeft size={16} />
              Back to editor
            </>
          ) : (
            <>
              <History size={16} />
              History
            </>
          )}
        </button>
        {!historyOpen && (
          <button
            onClick={runWorkflow}
            disabled={isRunning}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRunning ? <LoaderCircle size={16} className="animate-spin" /> : <Play size={16} />}

            {isRunning ? "Running..." : "Run Workflow"}
          </button>
        )}
      </div>
    </header>
  );
}
