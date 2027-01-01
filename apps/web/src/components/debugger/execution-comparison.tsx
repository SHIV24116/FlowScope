import { useRef } from "react";
import { Columns2, X } from "lucide-react";
import { useWorkflowStore } from "@/store/workflow-store";
import { compareExecutions } from "@/lib/compare-executions";

export default function ExecutionComparison() {
  const { viewedRun, executions, inspectRun, isRunning } = useWorkflowStore();
  const dialog = useRef<HTMLDialogElement>(null);
  if (!viewedRun?.replayOf) return null;
  const original = executions.find(
    (run) => run.id === viewedRun.replayOf && run.workflowId === viewedRun.workflowId,
  );
  if (!original) return <span className="text-xs text-muted">Original run expired</span>;
  const rows = compareExecutions(original, viewedRun);
  return (
    <>
      <button
        className="toolbar-action"
        disabled={isRunning}
        onClick={() => dialog.current?.showModal()}
      >
        <Columns2 size={15} />
        Compare runs
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="comparison-title"
        className="m-auto max-h-[85dvh] w-[850px] overflow-auto rounded-xl border border-border bg-surface p-6 text-foreground shadow-xl backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between">
          <h2 id="comparison-title" className="text-lg font-semibold">
            Original vs. replay
          </h2>
          <button
            className="toolbar-action"
            aria-label="Close comparison"
            onClick={() => dialog.current?.close()}
          >
            <X size={15} />
          </button>
        </div>
        <div className="my-5 grid grid-cols-2 gap-3">
          {[original, viewedRun].map((run, i) => (
            <div key={run.id} className="rounded-lg border border-border bg-background p-4">
              <p className="mb-2 text-xs text-muted">
                {i ? "Replay" : "Original"} · #{run.executionId.slice(0, 8)}
              </p>
              <span
                className={run.execution.status === "SUCCESS" ? "text-emerald-400" : "text-red-400"}
              >
                {run.execution.status}
              </span>{" "}
              · {run.execution.durationMs ?? 0} ms
            </div>
          ))}
        </div>
        <p className="mb-3 text-sm text-muted">
          {rows.filter((row) => row.after.reused).length} results reused. Expand a node to inspect
          both outputs and errors.
        </p>
        <div className="grid grid-cols-4 gap-3 px-3 py-2 text-xs text-muted">
          <span>Node</span>
          <span>Original</span>
          <span>Replay</span>
          <span>Result</span>
        </div>
        {rows.map(({ label, before, after, outputChanged }) => (
          <details key={after.nodeId} className="border-t border-border">
            <summary className="grid cursor-pointer grid-cols-4 gap-3 p-3 text-sm hover:bg-surface-hover">
              <span className="break-words">{label}</span>
              {[before, after].map((r, i) => (
                <span
                  key={i}
                  className={
                    r?.status === "FAILED"
                      ? "text-red-400"
                      : r?.status === "SUCCESS"
                        ? "text-emerald-400"
                        : "text-muted"
                  }
                >
                  {r?.status ?? "—"}
                </span>
              ))}
              <span className="text-violet-300">
                {after.reused ? "Reused" : outputChanged ? "Output changed" : "Same output"}
              </span>
            </summary>
            <div className="grid grid-cols-2 gap-3 pb-3">
              {[before, after].map((r, i) => (
                <pre key={i} className="overflow-auto rounded bg-background p-3 text-xs">
                  {JSON.stringify(
                    {
                      attempts: r?.attempts,
                      durationMs: r?.durationMs,
                      error: r?.error,
                      output: r?.output,
                    },
                    null,
                    2,
                  )}
                </pre>
              ))}
            </div>
          </details>
        ))}
        <button
          className="toolbar-action mt-4"
          onClick={() => {
            dialog.current?.close();
            inspectRun(original.id);
          }}
        >
          View original
        </button>
      </dialog>
    </>
  );
}
