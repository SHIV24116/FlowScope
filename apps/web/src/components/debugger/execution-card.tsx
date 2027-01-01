import type { ExecutionSnapshot } from "@flowscope/shared";
import { CircleCheck, CircleX, RotateCcw } from "lucide-react";
import { useWorkflowStore } from "@/store/workflow-store";

export default function ExecutionCard({ run }: { run: ExecutionSnapshot }) {
  const { viewedRun, inspectRun, isRunning } = useWorkflowStore();
  const success = run.execution.status === "SUCCESS";
  const active = viewedRun?.id === run.id;
  return (
    <button
      disabled={isRunning}
      aria-pressed={active}
      onClick={() => inspectRun(run.id)}
      className={`w-full rounded-xl border p-3 text-left text-xs transition-colors disabled:opacity-60 ${active ? "border-primary bg-violet-500/10" : "border-border hover:bg-surface-hover"}`}
    >
      <span className="flex items-center justify-between gap-2">
        <span
          className={`flex items-center gap-1.5 font-semibold ${success ? "text-emerald-400" : "text-red-400"}`}
        >
          {success ? <CircleCheck size={14} /> : <CircleX size={14} />}
          {run.execution.status}
        </span>
        <span className="text-muted">{run.execution.durationMs ?? 0} ms</span>
      </span>
      <span className="mt-3 flex items-center gap-1 font-mono" title={run.executionId}>
        {run.replayOf && (
          <>
            <RotateCcw size={12} />
            Replay
          </>
        )}{" "}
        #{run.executionId.slice(0, 8)}
      </span>
      <time className="mt-1 block text-muted" dateTime={run.createdAt}>
        {new Date(run.createdAt).toLocaleString()}
      </time>
    </button>
  );
}
