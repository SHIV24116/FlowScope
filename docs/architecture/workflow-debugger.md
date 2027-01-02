# How FlowScope runs and replays a workflow

## Follow a run through the code

```mermaid
flowchart LR
  A[Editor] --> B[Zustand store]
  B --> C[Validate graph]
  C -->|Valid| D[Execute in dependency order]
  C -->|Invalid| E[Display validation error]
  D --> F[Execution snapshot]
  F --> G[Local history]
  G --> H[Read-only inspector]
  H -->|Correct failed request| I[Replay from snapshot]
  I --> J[Linked snapshot]
  J --> G
  F --> K[Compare results]
  J --> K
```

1. [The workflow store](../../apps/web/src/store/workflow-store.ts) owns the current draft, selection and execution state. React Flow renders positions and edges. The store saves graph edits independently of history.
2. [Validation](../../packages/engine/src/validation/validate-workflow.ts) checks structure before building a graph. It checks endpoints, branches, reachability, cycles and request settings. A disconnected draft can be saved while it is being built.
3. [Execution](../../packages/engine/src/execution/execute-workflow.ts) visits nodes in topological order. The condition activates one branch. A node on an inactive path is skipped. A node waiting on a failed dependency is blocked.
4. [Snapshot creation](../../packages/engine/src/snapshots/create-snapshot.ts) copies the completed workflow and its execution. This isolates historical labels, positions, configuration and results from later edits.
5. [Replay](../../packages/engine/src/snapshots/replay-workflow.ts) validates the original run and selected failure. It clones the snapshot workflow, replaces the failed request configuration, and uses the saved input. Successful and skipped results are reused. The failed request and newly reachable downstream work run again.
6. [Comparison](../../apps/web/src/lib/compare-executions.ts) pairs a replay with its immediate parent using `replayOf`, then matches results by node ID. Expand a row to inspect attempts, duration, error and output. Reused durations belong to the earlier run.

## Three separate views of state

| Value       | Meaning                                   |
| ----------- | ----------------------------------------- |
| `workflow`  | Editable graph used by Run Workflow       |
| `snapshot`  | Latest result associated with the editor  |
| `viewedRun` | Historical run currently under inspection |

The canvas, Inspector and status bar use the same visible workflow and snapshot selectors. Opening History changes the displayed graph without replacing the editor draft. The Inspector overview lets you select a node by name when the graph is zoomed out.

## Browser storage

| Key                       | Contents                                |
| ------------------------- | --------------------------------------- |
| `flowscope-workflows-v1`  | Workflow library and active workflow ID |
| `flowscope-executions-v1` | Snapshot list ordered newest first      |

Run history is filtered by workflow ID. A rename keeps the history linked. Clearing history does not delete the workflow. If the browser cannot read the saved history, the app preserves the unreadable data and keeps new runs in memory. A quota warning means the newest results might disappear on reload.

## Troubleshooting

| Symptom                                         | What to check                                                                          |
| ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| The editor shows a validation error             | Check the status bar, trigger, output, connections and both condition branches.        |
| Fix & replay is missing                         | Open a failed execution in History and select its single failed Mock Request.          |
| The request still fails with HTTP 200           | Check failure simulation, latency, timeout and retry settings in the replay form.      |
| A replay succeeds but the next normal run fails | Apply the corrected settings in the editor using Save Changes.                         |
| The library looks empty after a restart         | Check that the browser profile, hostname and port match the previous session.          |
| Engine edits are missing in the UI              | Run `pnpm build:packages` or keep `pnpm watch:packages` running alongside the web app. |
