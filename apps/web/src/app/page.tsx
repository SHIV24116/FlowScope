"use client";

import { ReactFlowProvider } from "@xyflow/react";
import { useEffect } from "react";
import { LoaderCircle } from "lucide-react";
import { useWorkflowStore } from "@/store/workflow-store";

import Toolbar from "@/components/layout/toolbar";
import StatusBar from "@/components/layout/status-bar";
import NodeLibrary from "@/components/workflow/node-library";
import WorkflowCanvas from "@/components/workflow/workflow-canvas";
import ExecutionHistory from "@/components/debugger/execution-history";
import Inspector from "@/components/debugger/inspector";

export default function Home() {
  const initialize = useWorkflowStore((state) => state.initializeWorkflows);
  const initializeHistory = useWorkflowStore((state) => state.initializeHistory);
  const historyError = useWorkflowStore((state) => state.historyError);
  const ready = useWorkflowStore((state) => state.isHydrated);
  const storageError = useWorkflowStore((state) => state.storageError);
  const historyOpen = useWorkflowStore((state) => state.historyOpen);
  const viewedId = useWorkflowStore((state) => state.viewedRun?.id);
  const workflowId = useWorkflowStore((state) => state.workflow.id);
  useEffect(() => {
    initialize();
    initializeHistory();
  }, [initialize, initializeHistory]);

  if (!ready)
    return (
      <main className="grid h-dvh place-content-center gap-4 bg-background text-foreground">
        {storageError ? (
          <>
            <p role="alert" className="max-w-sm">
              {storageError}
            </p>
            <button className="toolbar-action justify-center" onClick={initialize}>
              Retry
            </button>
          </>
        ) : (
          <LoaderCircle aria-label="Loading workflows" className="animate-spin" />
        )}
      </main>
    );
  return (
    <main className="workspace flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <Toolbar />
      {historyError && (
        <p role="alert" className="bg-amber-950 px-5 py-2 text-sm text-amber-100">
          {historyError}
        </p>
      )}
      {storageError && (
        <p role="alert" className="bg-amber-950 px-5 py-2 text-sm text-amber-100">
          {storageError}
        </p>
      )}

      <div className="work-area flex min-h-0 flex-1">
        {historyOpen ? <ExecutionHistory /> : <NodeLibrary />}

        <ReactFlowProvider key={historyOpen ? "history-" + viewedId : workflowId}>
          <WorkflowCanvas />
        </ReactFlowProvider>

        <Inspector key={"inspector-" + (historyOpen ? viewedId : workflowId)} />
      </div>

      <StatusBar />
    </main>
  );
}
