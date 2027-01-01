import { create } from "zustand";

import { completeWorkshopWorkflow, executeWithSnapshot } from "@flowscope/engine";

import { NODE_TYPES, EDGE_BRANCHES } from "@flowscope/shared";

import type {
  Workflow,
  ExecutionSnapshot,
  NodePosition,
  NodeType,
  WorkflowNode,
  WorkflowEdge,
} from "@flowscope/shared";

import type { Connection } from "@xyflow/react";

import { validateConnection } from "@/lib/connection-validator";

import { createWorkflowNode } from "@/lib/node-factory";
import { loadWorkflowLibrary, saveWorkflowLibrary } from "@/lib/workflow-storage";

interface WorkflowState {
  workflows: Workflow[];
  isHydrated: boolean;
  storageError: string | null;
  initializeWorkflows: () => void;
  createWorkflow: (name: string) => void;
  loadWorkflow: (id: string) => void;
  renameWorkflow: (name: string) => void;
  deleteWorkflow: (id: string) => void;
  saveWorkflow: () => void;
  workflow: Workflow;
  selectedNodeId: string | null;
  snapshot: ExecutionSnapshot | null;
  isRunning: boolean;
  error: string | null;

  selectNode: (nodeId: string | null) => void;
  updateNodePosition: (nodeId: string, position: NodePosition) => void;
  runWorkflow: () => Promise<void>;
  addNode: (type: NodeType, position: NodePosition) => WorkflowNode | null;

  addEdge: (connection: Connection) => WorkflowEdge | null;
  deleteElements: (nodeIds: string[], edgeIds: string[]) => void;

  updateNode: (updatedNode: WorkflowNode) => void;
}

const example = structuredClone(completeWorkshopWorkflow);
const resetView = { selectedNodeId: null, snapshot: null, error: null };

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  workflow: example,
  workflows: [example],
  isHydrated: false,
  storageError: null,

  initializeWorkflows: () => {
    if (get().isHydrated) return;
    try {
      const library = loadWorkflowLibrary();
      if (!library) {
        set({ isHydrated: true, storageError: null });
        get().saveWorkflow();
        return;
      }
      const workflow = library.workflows.find((w) => w.id === library.activeWorkflowId);
      if (!workflow) throw new Error("Missing active workflow");
      set({
        workflow,
        workflows: library.workflows,
        isHydrated: true,
        storageError: null,
        ...resetView,
      });
    } catch {
      set({
        storageError:
          "Could not read saved workflows. Check browser storage and retry. Your saved data has been left untouched.",
      });
    }
  },

  saveWorkflow: () => {
    const { workflow, workflows, isHydrated } = get();
    if (!isHydrated) return;
    try {
      saveWorkflowLibrary({ workflows, activeWorkflowId: workflow.id });
      if (get().storageError) set({ storageError: null });
    } catch {
      set({
        storageError:
          "Changes are only in memory. Free up browser storage and click Save before leaving.",
      });
    }
  },

  createWorkflow: (name) => {
    const { workflows, isRunning, isHydrated } = get();
    if (!isHydrated || isRunning || !name.trim()) return;
    const workflow: Workflow = {
      id: crypto.randomUUID(),
      name: name.trim(),
      nodes: [createWorkflowNode(NODE_TYPES.MANUAL_TRIGGER, { x: 300, y: 100 })],
      edges: [],
    };
    set({ workflow, workflows: [...workflows, workflow], ...resetView });
  },

  loadWorkflow: (id) => {
    const { workflows, isRunning, isHydrated, workflow } = get();
    if (!isHydrated || isRunning || workflow.id === id) return;
    const next = workflows.find((w) => w.id === id);
    if (next) set({ workflow: next, ...resetView });
  },

  renameWorkflow: (name) => {
    const { workflow, isRunning, isHydrated } = get();
    if (!isHydrated || isRunning || !name.trim()) return;
    set({ workflow: { ...workflow, name: name.trim() }, snapshot: null, error: null });
  },

  deleteWorkflow: (id) => {
    const { workflows, workflow, isRunning, isHydrated } = get();
    if (!isHydrated || isRunning || workflows.length <= 1) return;
    const remaining = workflows.filter((w) => w.id !== id);
    if (remaining.length === workflows.length) return;
    if (workflow.id === id) {
      set({ workflows: remaining, workflow: remaining[0], ...resetView });
    } else {
      set({ workflows: remaining });
      get().saveWorkflow();
    }
  },

  selectedNodeId: null,

  snapshot: null,

  isRunning: false,

  error: null,

  selectNode: (nodeId) => {
    set({ selectedNodeId: nodeId });
  },

  addNode: (type, position) => {
    const { workflow, isRunning } = get();

    // Prevent editing during execution.
    if (isRunning) {
      return null;
    }

    // Allow only one manual trigger.
    if (
      type === NODE_TYPES.MANUAL_TRIGGER &&
      workflow.nodes.some((node) => node.type === NODE_TYPES.MANUAL_TRIGGER)
    ) {
      set({
        error: "A workflow can contain only one manual trigger.",
      });

      return null;
    }

    // Create the new node.
    const newNode = createWorkflowNode(type, position);

    set({
      workflow: {
        ...workflow,
        nodes: [...workflow.nodes, newNode],
      },

      selectedNodeId: newNode.id,

      snapshot: null,

      error: null,
    });

    return newNode;
  },

  addEdge: (connection) => {
    const { workflow, isRunning } = get();

    if (isRunning) {
      return null;
    }

    // Determine the connection branch.
    const branch =
      connection.sourceHandle === EDGE_BRANCHES.TRUE
        ? EDGE_BRANCHES.TRUE
        : connection.sourceHandle === EDGE_BRANCHES.FALSE
          ? EDGE_BRANCHES.FALSE
          : EDGE_BRANCHES.ALWAYS;

    // Create the proposed edge.
    const newEdge: WorkflowEdge = {
      id: crypto.randomUUID(),
      source: connection.source,
      target: connection.target,
      branch,
    };

    // Validate before storing.
    const error = validateConnection(workflow, newEdge);

    if (error) {
      set({ error });
      return null;
    }

    // Save the valid connection.
    set({
      workflow: {
        ...workflow,
        edges: [...workflow.edges, newEdge],
      },

      snapshot: null,
      error: null,
    });

    return newEdge;
  },

  deleteElements: (nodeIds, edgeIds) => {
    const { workflow, selectedNodeId, isRunning } = get();

    if (isRunning) {
      return;
    }

    const removedNodes = new Set(nodeIds);
    const removedEdges = new Set(edgeIds);

    // Remove selected nodes.
    const remainingNodes = workflow.nodes.filter((node) => !removedNodes.has(node.id));

    // Remove selected edges and connections to deleted nodes.
    const remainingEdges = workflow.edges.filter(
      (edge) =>
        !removedEdges.has(edge.id) &&
        !removedNodes.has(edge.source) &&
        !removedNodes.has(edge.target),
    );

    set({
      workflow: {
        ...workflow,
        nodes: remainingNodes,
        edges: remainingEdges,
      },

      selectedNodeId: selectedNodeId && removedNodes.has(selectedNodeId) ? null : selectedNodeId,

      snapshot: null,
      error: null,
    });
  },

  updateNode: (updatedNode) => {
    if (get().isRunning) {
      return;
    }

    set((state) => ({
      workflow: {
        ...state.workflow,

        nodes: state.workflow.nodes.map((node) =>
          node.id === updatedNode.id
            ? {
                ...updatedNode,
                position: node.position,
              }
            : node,
        ),
      },

      snapshot: null,
      error: null,
    }));
  },

  updateNodePosition: (nodeId, position) => {
    if (get().isRunning) return;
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

// Only a new active workflow reference triggers autosave, never execution or selection changes.
useWorkflowStore.subscribe((state, previous) => {
  if (!previous.isHydrated || state.workflow === previous.workflow) return;
  const { workflow, workflows } = state;
  if (!workflows.includes(workflow)) {
    useWorkflowStore.setState({
      workflows: workflows.map((w) => (w.id === workflow.id ? workflow : w)),
    });
  }
  state.saveWorkflow();
});
