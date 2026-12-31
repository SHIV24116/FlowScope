import { create } from "zustand";

import { completeWorkshopWorkflow, executeWithSnapshot } from "@flowscope/engine";

import type { Workflow, ExecutionSnapshot, NodePosition } from "@flowscope/shared";

interface WorkflowState {
  workflow: Workflow;
  selectedNodeId: string | null;
  snapshot: ExecutionSnapshot | null;
  isRunning: boolean;
  error: string | null;

  selectNode: (nodeId: string | null) => void;
  updateNodePosition: (nodeId: string, position: NodePosition) => void;
  runWorkflow: () => Promise<void>;
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  workflow: structuredClone(completeWorkshopWorkflow),

  selectedNodeId: null,

  snapshot: null,

  isRunning: false,

  error: null,

  selectNode: (nodeId) => {
    set({ selectedNodeId: nodeId });
  },

  updateNodePosition: (nodeId, position) => {
    set(({ workflow }) => ({
      workflow: {
        ...workflow,
        nodes: workflow.nodes.map((node) =>
          node.id === nodeId ? { ...node, position: { ...position } } : node,
        ),
      },
    }));
  },

  runWorkflow: async () => {
    if (get().isRunning) {
      return;
    }

    set({
      isRunning: true,
      error: null,
      snapshot: null,
    });

    try {
      const snapshot = await executeWithSnapshot(crypto.randomUUID(), get().workflow);

      set({ snapshot });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Workflow execution failed",
      });
    } finally {
      set({ isRunning: false });
    }
  },
}));
