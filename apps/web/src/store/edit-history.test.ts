import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useWorkflowStore as store } from "./workflow-store";
import { loadWorkflowLibrary } from "../lib/workflow-storage";

const state = store.getState;
beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
  store.setState(store.getInitialState(), true);
  state().initializeWorkflows();
  state().initializeHistory();
});
afterEach(() => vi.unstubAllGlobals());

it("restores a deleted node and both wires together, including autosave", () => {
  const initial = state().workflow;
  state().selectNode("email");
  state().deleteElements(["email"], []);
  const deleted = state().workflow;
  expect(deleted.edges).toHaveLength(initial.edges.length - 2);
  expect(state().selectedNodeId).toBeNull();
  state().undo();
  expect(state().workflow).toEqual(initial);
  expect(state().selectedNodeId).toBe("email");
  expect(loadWorkflowLibrary()?.workflows[0]).toEqual(initial);
  state().redo();
  expect(loadWorkflowLibrary()?.workflows[0]).toEqual(deleted);
});

it("undoes and redoes node and connection creation and edge deletion", () => {
  state().createWorkflow("Test");
  const trigger = state().workflow.nodes[0];
  const output = state().addNode("OUTPUT", { x: 10, y: 240 })!;
  const edge = state().addEdge({
    source: trigger.id,
    target: output.id,
    sourceHandle: null,
    targetHandle: null,
  })!;
  state().deleteElements([], [edge.id]);
  state().undo();
  expect(state().workflow.edges).toEqual([edge]);
  state().undo();
  expect(state().workflow.edges).toEqual([]);
  state().undo();
  expect(state().workflow.nodes).toEqual([trigger]);
  state().redo();
  state().redo();
  expect(state().workflow.edges).toEqual([edge]);
  state().redo();
  expect(state().workflow.edges).toEqual([]);
});

it("records a multi-node move once and ignores identical positions", () => {
  const initial = state().workflow;
  const moves = initial.nodes
    .slice(0, 2)
    .map(({ id }, i) => ({ id, position: { x: i + 10, y: 20 } }));
  state().moveNodes(moves);
  const moved = state().workflow;
  state().moveNodes(moves);
  expect(state().past).toHaveLength(1);
  state().undo();
  expect(state().workflow).toEqual(initial);
  state().redo();
  expect(state().workflow).toEqual(moved);
});

it("ignores rejected edits and clears redo on a new change", () => {
  state().renameWorkflow("New");
  state().undo();
  state().addNode("MANUAL_TRIGGER", { x: 1, y: 1 });
  state().deleteElements([], []);
  state().updateNode(state().workflow.nodes[0]);
  expect(state().future).toHaveLength(1);
  state().addNode("OUTPUT", { x: 0, y: 0 });
  expect(state().future).toHaveLength(0);
});

it("keeps only 50 edits and resets on switch", () => {
  const original = state().workflow.id;
  state().createWorkflow("Other");
  for (let i = 1; i <= 51; i++) state().renameWorkflow(String(i));
  expect(state().past).toHaveLength(50);
  for (let i = 0; i < 51; i++) state().undo();
  expect(state().workflow.name).toBe("1");
  state().redo();
  state().loadWorkflow(original);
  expect(state().past).toEqual([]);
  expect(state().future).toEqual([]);
});

it("locks edits during execution and inspection and preserves saved runs", async () => {
  const email = state().workflow.nodes.find((n) => n.id === "email");
  if (email?.type !== "MOCK_REQUEST") throw Error("Missing fixture");
  const change = { ...email, label: "Changed", config: { ...email.config, statusCode: 503 } };
  state().updateNode(change);
  const run = state().runWorkflow();
  state().undo();
  expect(state().past).toHaveLength(1);
  await run;
  state().toggleHistory();
  state().undo();
  expect(state().past).toHaveLength(1);
  state().toggleHistory();
  state().undo();
  expect(state().workflow.nodes).toContainEqual(email);
  expect(state().snapshot).toBeNull();
  expect(state().executions[0].execution.status).toBe("FAILED");
  state().redo();
  expect(state().workflow.nodes).toContainEqual(change);
});
