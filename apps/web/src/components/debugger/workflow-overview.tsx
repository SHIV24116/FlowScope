import { ChevronRight, ScanLine, CircleCheck, CircleX, CircleDashed } from "lucide-react";
import { useWorkflowStore, visibleSnapshot, visibleWorkflow } from "@/store/workflow-store";

export default function WorkflowOverview() {
  const workflow = useWorkflowStore(visibleWorkflow);
  const snapshot = useWorkflowStore(visibleSnapshot);
  const selectNode = useWorkflowStore((state) => state.selectNode);
  const historyOpen = useWorkflowStore((state) => state.historyOpen);
  const isRunning = useWorkflowStore((state) => state.isRunning);
  const results = new Map(snapshot?.execution.nodeResults.map((r) => [r.nodeId, r]));
  const success = snapshot?.execution.status === "SUCCESS";
  const Icon = snapshot ? (success ? CircleCheck : CircleX) : ScanLine;
  const title = isRunning
    ? "Running workflow"
    : snapshot
      ? success
        ? "Run complete"
        : "Run failed"
      : historyOpen
        ? "No saved runs"
        : "Explore the workflow";
  return (
    <div>
      <div className="rounded-xl border border-border bg-gradient-to-br from-violet-500/10 to-transparent p-4">
        <Icon
          size={22}
          className={!snapshot ? "text-violet-300" : success ? "text-emerald-400" : "text-red-400"}
        />
        <h3 className="mt-3 font-semibold">{title}</h3>
        <p className="mt-2 text-sm leading-5 text-muted">
          {snapshot
            ? `${[...results.values()].filter((r) => r.status === "SUCCESS").length} of ${results.size} nodes succeeded. Select a node to inspect its result.`
            : historyOpen
              ? "Return to the editor and run this workflow to save a snapshot."
              : "Select a node to edit its settings. Run the workflow to see each step’s input and output."}
        </p>
      </div>
      <h3 className="mt-6 mb-2 text-[11px] font-medium tracking-widest text-muted uppercase">
        Workflow nodes · {workflow.nodes.length}
      </h3>
      {workflow.nodes.map((node) => {
        const status = results.get(node.id)?.status;
        const Mark =
          status === "SUCCESS" ? CircleCheck : status === "FAILED" ? CircleX : CircleDashed;
        return (
          <button
            key={node.id}
            onClick={() => selectNode(node.id)}
            className="flex w-full items-center gap-2 rounded-lg px-1.5 py-2.5 text-left text-sm hover:bg-surface-hover"
          >
            <Mark
              size={14}
              className={
                status === "FAILED"
                  ? "text-red-400"
                  : status === "SUCCESS"
                    ? "text-emerald-400"
                    : "text-muted"
              }
            />
            <span className="min-w-0 flex-1 truncate" title={node.label}>
              {node.label}
            </span>
            {status && <span className="text-[10px] text-muted">{status}</span>}
            <ChevronRight size={13} className="text-muted" />
          </button>
        );
      })}
      {!historyOpen && (
        <p className="mt-4 border-t border-border pt-4 text-xs leading-5 text-muted">
          To test replay, set a Mock Request to 503, save and run. Open History to fix the failed
          step.
        </p>
      )}
    </div>
  );
}
