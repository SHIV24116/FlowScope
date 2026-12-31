"use client";

import Toolbar from "@/components/layout/toolbar";

import StatusBar from "@/components/layout/status-bar";

import NodeLibrary from "@/components/workflow/node-library";

import WorkflowCanvas from "@/components/workflow/workflow-canvas";

import Inspector from "@/components/debugger/inspector";

export default function Home() {
  return (
    <main className="flex h-dvh min-w-[960px] flex-col overflow-hidden bg-background text-foreground">
      <Toolbar />

      <div className="flex min-h-0 flex-1">
        <NodeLibrary />

        <WorkflowCanvas />

        <Inspector />
      </div>

      <StatusBar />
    </main>
  );
}
