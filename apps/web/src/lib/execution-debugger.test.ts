import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import {
  useWorkflowStore as store,
  visibleWorkflow,
  visibleSnapshot,
} from "../store/workflow-store";
import { loadExecutions, MAX_EXECUTIONS } from "./execution-storage";
import { compareExecutions } from "./compare-executions";

const state = store.getState;
const key = "flowscope-executions-v1";
const values = new Map<string, string>();

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", {
    getItem: (name: string) => values.get(name) ?? null,
    setItem: (name: string, value: string) => values.set(name, value),
  });
  store.setState(store.getInitialState(), true);
  state().initializeWorkflows();
  state().initializeHistory();
});
afterEach(() => vi.unstubAllGlobals());

async function failEmail() {
  const email = state().workflow.nodes.find((n) => n.id === "email");
  if (email?.type !== "MOCK_REQUEST") throw Error("Missing email fixture");
  state().updateNode({ ...email, config: { ...email.config, statusCode: 503 } });
  await state().runWorkflow();
  expect(state().snapshot?.execution.status).toBe("FAILED");
  state().toggleHistory();
  return email;
}

describe("Execution debugger", () => {
  it("restores completed runs newest first and deduplicates IDs", async () => {
    await state().runWorkflow();
    await state().runWorkflow();
    state().addExecution(state().executions[0]);
    expect(loadExecutions()).toEqual(state().executions);
    expect(loadExecutions()).toHaveLength(2);
    expect(loadExecutions()[0].id).toBe(state().snapshot?.id);
  });
  it("caps storage and memory at the latest 30 runs", async () => {
    await state().runWorkflow();
    const run = state().executions[0];
    for (let i = 0; i <= MAX_EXECUTIONS; i++) state().addExecution({ ...run, id: String(i) });
    expect(state().executions).toHaveLength(MAX_EXECUTIONS);
    expect(loadExecutions().at(-1)?.id).toBe("1");
  });
  it("keeps corrupt data intact and accepts new runs in memory", async () => {
    values.set(key, "[{}]");
    store.setState({ historyLoaded: false });
    state().initializeHistory();
    await state().runWorkflow();
    expect(state().historyError).toBeTruthy();
    expect(state().executions).toHaveLength(1);
    expect(values.get(key)).toBe("[{}]");
  });
  it("keeps results visible after quota failure and retries on the next run", async () => {
    vi.spyOn(localStorage, "setItem").mockImplementationOnce(() => {
      throw Error("full");
    });
    await state().runWorkflow();
    expect(state().historyError).toBeTruthy();
    expect(state().snapshot?.execution.status).toBe("SUCCESS");
    await state().runWorkflow();
    expect(state().historyError).toBeNull();
    expect(loadExecutions()).toHaveLength(2);
  });
  it("isolates the displayed snapshot and prevents editing during inspection", async () => {
    await state().runWorkflow();
    const first = state().workflow;
    state().renameWorkflow("Edited");
    state().toggleHistory();
    expect(visibleWorkflow(state())).toEqual(first);
    state().deleteElements(["email"], []);
    state().updateNodePosition("email", { x: 0, y: 0 });
    state().renameWorkflow("Blocked");
    await state().runWorkflow();
    expect(state().executions).toHaveLength(1);
    expect(state().workflow).toEqual({ ...first, name: "Edited" });
    state().toggleHistory();
    expect(visibleWorkflow(state()).name).toBe("Edited");
    expect(visibleSnapshot(state())).toBeNull();
  });
  it("links replay to its failure, compares results and preserves the draft", async () => {
    const email = await failEmail();
    expect(state().selectedNodeId).toBe("email");
    const original = structuredClone(state().executions[0]);
    await state().replay(email.id, email.config);
    const [replay, failed] = loadExecutions();
    expect(failed).toEqual(original);
    expect(replay.execution.status).toBe("SUCCESS");
    expect(replay.executionId).not.toBe(original.executionId);
    expect(state().workflow).toEqual(original.workflow);
    expect(state().viewedRun).toEqual(replay);
    const rows = compareExecutions(original, replay);
    expect(rows.some((row) => row.after.reused)).toBe(true);
    expect(rows.find((row) => row.after.nodeId === "email")).toMatchObject({
      before: { status: "FAILED" },
      after: { status: "SUCCESS" },
      outputChanged: true,
    });
    expect(() => compareExecutions(replay, original)).toThrow();
  });
  it("rejects replay on the wrong node without recording an execution", async () => {
    const email = await failEmail();
    await state().replay("trigger", email.config);
    expect(state().error).toBeTruthy();
    expect(loadExecutions()).toHaveLength(1);
  });
  it("filters inspection and clearing by workflow ID", async () => {
    await state().runWorkflow();
    const first = state().executions[0];
    state().createWorkflow("Other");
    const out = state().addNode("OUTPUT", { x: 0, y: 200 })!;
    state().addEdge({
      source: state().workflow.nodes[0].id,
      target: out.id,
      sourceHandle: null,
      targetHandle: null,
    });
    await state().runWorkflow();
    expect(loadExecutions()).toHaveLength(2);
    state().inspectRun(first.id);
    expect(state().viewedRun).toBeNull();
    state().toggleHistory();
    state().clearHistory();
    expect(loadExecutions()).toEqual([first]);
    expect(state().viewedRun).toBeNull();
  });
});
