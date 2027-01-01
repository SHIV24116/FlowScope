import { MousePointer2, SlidersHorizontal } from "lucide-react";

import { useWorkflowStore, visibleWorkflow, visibleSnapshot } from "@/store/workflow-store";
import ReplayPanel from "./replay-panel";
import NodeEditor from "./node-editor";

export default function Inspector() {
  const workflow = useWorkflowStore(visibleWorkflow);

  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);

  const snapshot = useWorkflowStore(visibleSnapshot);

  const historyOpen = useWorkflowStore((state) => state.historyOpen);
  const node = workflow.nodes.find((entry) => entry.id === selectedNodeId);

  const result = snapshot?.execution.nodeResults.find((entry) => entry.nodeId === selectedNodeId);

  return (
    <aside className="w-80 shrink-0 overflow-y-auto border-l border-border bg-surface p-5">
      <div className="mb-6 flex items-center gap-2">
        <SlidersHorizontal size={17} className="text-muted" />

        <h2 className="text-sm font-semibold">Inspector</h2>
      </div>

      {!node ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <MousePointer2 size={30} className="text-muted" />

          <p className="text-sm text-muted">
            Select a node to inspect its configuration and execution data.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            <h3 className="text-base font-semibold">{node.label}</h3>

            <p className="mt-1 text-xs text-muted">{node.type}</p>
          </div>

          {historyOpen && result?.error && (
            <p
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
            >
              {result.error.code} · {result.error.message}
            </p>
          )}
          {historyOpen && result?.status === "FAILED" && <ReplayPanel node={node} />}
          {historyOpen ? (
            <details className="editor-section">
              <summary>Saved configuration</summary>
              <pre className="overflow-auto text-xs">{JSON.stringify(node.config, null, 2)}</pre>
            </details>
          ) : (
            <NodeEditor key={node.id} node={node} />
          )}

          {result && (
            <>
              <div className="space-y-2 text-sm">
                <p>Status: {result.status}</p>

                {result.reused && <p className="text-violet-300">Reused from previous run</p>}
                <p>Attempts: {result.attempts}</p>

                <p>Duration: {result.durationMs ?? 0} ms</p>
              </div>

              <div>
                <h4 className="mb-2 text-xs text-muted">INPUT</h4>

                <pre className="overflow-auto rounded-lg border border-border bg-background p-3 text-xs leading-6">
                  {JSON.stringify(result.input, null, 2)}
                </pre>
              </div>

              <div>
                <h4 className="mb-2 text-xs text-muted">OUTPUT</h4>

                <pre className="overflow-auto rounded-lg border border-border bg-background p-3 text-xs leading-6">
                  {JSON.stringify(result.output, null, 2)}
                </pre>
              </div>

              {!historyOpen && result.error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                  {result.error.code} · {result.error.message}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </aside>
  );
}
