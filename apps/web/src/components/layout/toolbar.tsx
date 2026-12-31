import { Workflow, Play, LoaderCircle, ChevronRight } from "lucide-react";

import { useWorkflowStore } from "@/store/workflow-store";

export default function Toolbar() {
  const workflow = useWorkflowStore((state) => state.workflow);
  const isRunning = useWorkflowStore((state) => state.isRunning);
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

        <span className="truncate text-sm text-muted">{workflow.name}</span>
      </div>

      <button
        onClick={runWorkflow}
        disabled={isRunning}
        className="flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isRunning ? <LoaderCircle size={16} className="animate-spin" /> : <Play size={16} />}

        {isRunning ? "Running..." : "Run Workflow"}
      </button>
    </header>
  );
}
