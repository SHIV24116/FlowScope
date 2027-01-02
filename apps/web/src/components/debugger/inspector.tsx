import { useEffect, useRef } from "react";
import { X, SlidersHorizontal } from "lucide-react";

import { useWorkflowStore, visibleWorkflow, visibleSnapshot } from "@/store/workflow-store";
import WorkflowOverview from "./workflow-overview";
import ReplayPanel from "./replay-panel";
import NodeEditor from "./node-editor";

export default function Inspector() {
  const workflow = useWorkflowStore(visibleWorkflow);

  const selectNode = useWorkflowStore((state) => state.selectNode);
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);

  const restoreVersion = useWorkflowStore((state) => state.restoreVersion);
  const snapshot = useWorkflowStore(visibleSnapshot);

  const historyOpen = useWorkflowStore((state) => state.historyOpen);
  const node = workflow.nodes.find((entry) => entry.id === selectedNodeId);

  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const current = panel.current;
    if (!current) return;
    current.scrollTop = 0;
    if (selectedNodeId && window.matchMedia("(max-width: 959px)").matches) {
      current.scrollIntoView({ block: "start" });
    }
  }, [selectedNodeId]);

  const result = snapshot?.execution.nodeResults.find((entry) => entry.nodeId === selectedNodeId);

  return (
    <aside
      ref={panel}
      aria-label="Inspector"
      className="inspector w-80 shrink-0 overflow-y-auto border-l border-border bg-surface p-5"
    >
      <div className="mb-6 flex items-center gap-2">
        <SlidersHorizontal size={17} className="text-muted" />

        <h2 className="text-sm font-semibold">Inspector</h2>
        {node && (
          <button
            aria-label="Close node details"
            className="ml-auto rounded-md p-1 text-muted hover:bg-surface-hover hover:text-white"
            onClick={() => selectNode(null)}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {!node ? (
        <WorkflowOverview />
      ) : (
        <div className="space-y-6">
          <div>
            <h3 className="break-words text-base font-semibold">{node.label}</h3>

            <p className="mt-1 text-xs text-muted">{node.type}</p>
          </div>

          {result?.error && (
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
            <NodeEditor key={node.id + ":" + restoreVersion} node={node} />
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
            </>
          )}
        </div>
      )}
    </aside>
  );
}
