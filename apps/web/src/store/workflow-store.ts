import { create } from "zustand";

import { completeWorkshopWorkflow, executeWithSnapshot, replayWorkflow } from "@flowscope/engine";

import { NODE_TYPES, EDGE_BRANCHES } from "@flowscope/shared";

import type {
  Workflow,
  ExecutionSnapshot,
  MockRequestConfig,
  NodePosition,
  NodeType,
  WorkflowNode,
  WorkflowEdge,
} from "@flowscope/shared";

import type { Connection } from "@xyflow/react";

import { validateConnection } from "../lib/connection-validator";

import { createWorkflowNode } from "../lib/node-factory";
import { loadWorkflowLibrary, saveWorkflowLibrary } from "../lib/workflow-storage";

import { loadExecutions, saveExecutions, MAX_EXECUTIONS } from "../lib/execution-storage";

interface Edit {
  workflow: Workflow;
  selectedNodeId: string | null;
}

interface WorkflowState {
  past: Edit[];
  future: Edit[];
  restoreVersion: number;
  undo: () => void;
  redo: () => void;
  moveNodes: (moves: { id: string; position: NodePosition }[]) => void;
  replay: (nodeId: string, config: MockRequestConfig) => Promise<void>;
  historyOpen: boolean;
  viewedRun: ExecutionSnapshot | null;
  toggleHistory: () => void;
  inspectRun: (id: string) => void;
  executions: ExecutionSnapshot[];
  historyError: string | null;
  historyLoaded: boolean;
  initializeHistory: () => void;
  addExecution: (run: ExecutionSnapshot) => void;
  clearHistory: () => void;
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
const resetView = { selectedNodeId: null, snapshot: null, error: null, past: [], future: [] };
const EDIT_LIMIT = 50;

// Graph updates are immutable. Unchanged nodes can be shared between edits.
function currentEdit({ workflow, selectedNodeId }: WorkflowState): Edit {
  return { workflow, selectedNodeId };
}

function recordEdit(state: WorkflowState) {
  return { past: [...state.past, currentEdit(state)].slice(-EDIT_LIMIT), future: [] };
}

function restoreEdit(
  state: WorkflowState,
  direction: "undo" | "redo",
): Partial<WorkflowState> | WorkflowState {
  const undo = direction === "undo";
  const source = undo ? state.past : state.future;
  const target = source.at(-1);
  if (!target || state.historyOpen || state.isRunning || target.workflow.id !== state.workflow.id)
    return state;
  const reverse = [...(undo ? state.future : state.past), currentEdit(state)];
  return {
    ...target,
    past: undo ? source.slice(0, -1) : reverse,
    future: undo ? reverse : source.slice(0, -1),
    restoreVersion: state.restoreVersion + 1,
    snapshot: null,
    error: null,
  };
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  past: [],
  future: [],
  restoreVersion: 0,
  undo: () => set((state) => restoreEdit(state, "undo")),
  redo: () => set((state) => restoreEdit(state, "redo")),
  replay: async (nodeId, config) => {
    const { viewedRun, isRunning } = get();
    if (!viewedRun || isRunning) return;
    set({ isRunning: true, error: null });
    try {
      const run = await replayWorkflow(crypto.randomUUID(), viewedRun, nodeId, config);
      get().addExecution(run);
      set({
        viewedRun: run,
        selectedNodeId:
          run.execution.nodeResults.find((r) => r.status === "FAILED")?.nodeId ?? nodeId,
      });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Replay failed." });
    } finally {
      set({ isRunning: false });
    }
  },
  historyOpen: false,
  viewedRun: null,
  toggleHistory: () => {
    const { historyOpen, isRunning, executions, workflow } = get();
    if (isRunning) return;
    set({ historyOpen: !historyOpen, viewedRun: null, selectedNodeId: null, error: null });
    const latest = executions.find((run) => run.workflowId === workflow.id);
    if (!historyOpen && latest) get().inspectRun(latest.id);
  },
  inspectRun: (id) => {
    const { executions, workflow, isRunning } = get();
    const run = executions.find((entry) => entry.workflowId === workflow.id && entry.id === id);
    if (!run || isRunning) return;
    const failed = run.execution.nodeResults.find((result) => result.status === "FAILED");
    set({ historyOpen: true, viewedRun: run, selectedNodeId: failed?.nodeId ?? null, error: null });
  },
  executions: [],
  historyError: null,
  historyLoaded: false,
  initializeHistory: () => {
    if (get().historyLoaded) return;
    try {
      set({ executions: loadExecutions(), historyLoaded: true, historyError: null });
    } catch {
      set({
        historyError:
          "Cannot read execution history. New runs are temporary until storage is restored.",
      });
    }
  },
  addExecution: (run) => {
    const { executions, historyLoaded } = get();
    const next = [run, ...executions.filter((entry) => entry.id !== run.id)].slice(
      0,
      MAX_EXECUTIONS,
    );
    set({ executions: next });
    if (!historyLoaded) return;
    try {
      saveExecutions(next);
      set({ historyError: null });
    } catch {
      set({
        historyError:
          "Execution history could not be saved. Free browser storage before the next run.",
      });
    }
  },
  clearHistory: () => {
    const { workflow, executions, historyLoaded, isRunning } = get();
    if (!historyLoaded || isRunning) return;
    const remaining = executions.filter((run) => run.workflowId !== workflow.id);
    try {
      saveExecutions(remaining);
      set({
        executions: remaining,
        viewedRun: null,
        historyError: null,
        snapshot: null,
        selectedNodeId: null,
        error: null,
      });
    } catch {
      set({ historyError: "Could not clear execution history." });
    }
  },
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
    if (get().historyOpen || !isHydrated || isRunning || !name.trim()) return;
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
    if (get().historyOpen || !isHydrated || isRunning || workflow.id === id) return;
    const next = workflows.find((w) => w.id === id);
    if (next) set({ workflow: next, ...resetView });
  },

  renameWorkflow: (name) => {
    const { workflow, isRunning, isHydrated } = get();
    if (get().historyOpen || !isHydrated || isRunning || !name.trim()) return;
    if (name.trim() === workflow.name) return;
    set({
      ...recordEdit(get()),
      workflow: { ...workflow, name: name.trim() },
      snapshot: null,
      error: null,
    });
  },

  deleteWorkflow: (id) => {
    const { workflows, workflow, isRunning, isHydrated } = get();
    if (get().historyOpen || !isHydrated || isRunning || workflows.length <= 1) return;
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
    if (get().historyOpen || isRunning) {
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
      ...recordEdit(get()),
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

    if (get().historyOpen || isRunning) {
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
      ...recordEdit(get()),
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

    if (get().historyOpen || isRunning) {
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

    if (
      remainingNodes.length === workflow.nodes.length &&
      remainingEdges.length === workflow.edges.length
    )
      return;
    set({
      ...recordEdit(get()),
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
    if (get().historyOpen || get().isRunning) {
      return;
    }

    const old = get().workflow.nodes.find((node) => node.id === updatedNode.id);
    if (
      !old ||
      (old.label === updatedNode.label &&
        old.type === updatedNode.type &&
        JSON.stringify(old.config) === JSON.stringify(updatedNode.config))
    )
      return;
    set((state) => ({
      ...recordEdit(state),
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

  updateNodePosition: (id, position) => get().moveNodes([{ id, position }]),

  moveNodes: (moves) => {
    const state = get();
    if (state.historyOpen || state.isRunning) return;
    const positions = new Map(moves.map(({ id, position }) => [id, position]));
    const nodes = state.workflow.nodes.map((node) => {
      const next = positions.get(node.id);
      if (!next || (next.x === node.position.x && next.y === node.position.y)) return node;
      return { ...node, position: { ...next } };
    });
    if (nodes.every((node, i) => node === state.workflow.nodes[i])) return;
    set({ ...recordEdit(state), workflow: { ...state.workflow, nodes }, error: null });
  },

  runWorkflow: async () => {
    if (get().historyOpen || get().isRunning) {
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
      get().addExecution(snapshot);
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Workflow execution failed",
      });
    } finally {
      set({ isRunning: false });
    }
  },
}));

// Snapshot views never replace the editable workflow or trigger its autosave.
export const visibleWorkflow = (state: WorkflowState) =>
  state.viewedRun?.workflow ?? state.workflow;
export const visibleSnapshot = (state: WorkflowState) =>
  state.historyOpen ? state.viewedRun : state.snapshot;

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
