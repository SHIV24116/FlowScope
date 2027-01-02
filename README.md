# FlowScope

FlowScope is a visual debugger for simulated workflows. Build a graph, introduce a failure, and replay the failed step with a corrected configuration. Compare the two runs to see which results the engine reused and which steps ran again.

## Run locally

Use Node.js 24 and pnpm 12.30.1. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000) or the address printed by Next.js. The development command builds the shared types and engine before starting the web app. This version runs entirely in the browser with mock requests. No database, credentials or Docker setup is required.

## Try a failure and replay

Start with **Complete Workshop Registration**, the example loaded on first use.

1. Click **Run Workflow**. The default registration follows the eligible branch. The waitlist is skipped.
2. Select **Send Confirmation Email** on the canvas or in the Inspector. Set **HTTP Status Code** to `503`, click **Save Changes**, then run again.
3. Open **History**. The latest failed run selects the email node. Its downstream output is blocked.
4. Expand **Fix & replay**, set the code to `200`, then choose **Replay from here**.
5. Click **Compare runs**. The email changes from failed to successful and the output changes from blocked to successful. Five earlier results are reused, including the skipped waitlist.
6. Click **Back to editor** after closing the comparison. Restore the email code to `200` and click **Save Changes** if you want future runs to succeed. A replay changes only its own copy.

## Build your own workflow

Choose **New** and enter a name. A manual trigger is included. Drag a **Mock Request** and an **Output** from the library. Connect the trigger’s bottom port to the request’s top port, then connect the request to the output. Select a wire and use **Delete connection** to remove it.

| Node           | Purpose                                                     |
| -------------- | ----------------------------------------------------------- |
| Manual Trigger | Supplies the starting JSON object                           |
| Mock Request   | Simulates a response, HTTP error, latency, timeout or retry |
| Condition      | Chooses a TRUE or FALSE path from a field comparison        |
| Transform      | Maps source fields into a new object                        |
| Output         | Marks a final result                                        |

Use a desktop browser for drag-and-drop editing. On narrow screens, scroll the library sideways and use the Inspector below the canvas to review node details.

## Undo and redo

Use the curved arrows in the toolbar, **Ctrl+Z** to undo, and **Ctrl+Y** or **Ctrl+Shift+Z** to redo. On macOS, use **Command+Z** and **Command+Shift+Z**. Text fields keep their own undo behavior.

The editor remembers up to 50 edits, including workflow renames, saved node settings, moves, connections and deletions. Undoing a node deletion also restores its wires. New edits clear redo. Switching workflows or reloading clears the edit stacks. Undo and redo are disabled during runs and in History. They do not reverse executions or restore deleted workflows.

## Storage and limits

- Workflow definitions and the active selection are saved in this browser. Click **Save Changes** to apply node form edits before switching views.
- History retains the newest 30 completed runs across all workflows. **Clear history** applies to the current workflow. An expired parent can no longer be compared with its replay.
- Snapshots include configuration, inputs and outputs. Use synthetic data and keep secrets out of the demo. Changing browser, hostname or port changes which local data is visible.
- Replay supports exactly one failed Mock Request. A graph rejected during validation produces no execution snapshot.

## Development

| Command               | Purpose                                                 |
| --------------------- | ------------------------------------------------------- |
| `pnpm build:packages` | Compile the engine and shared types                     |
| `pnpm watch:packages` | Rebuild packages while editing engine code              |
| `pnpm typecheck:web`  | Check the frontend types                                |
| `pnpm check`          | Check formatting, lint, compile packages and run Vitest |
| `pnpm build:web`      | Build the packages and Next.js app                      |

See the [architecture and debugging guide](docs/architecture/workflow-debugger.md) for the execution path, source files and troubleshooting tips.
