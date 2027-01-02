import { useRef, useState } from "react";
import { Check, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { useWorkflowStore } from "@/store/workflow-store";

type Action = "New" | "Rename" | "Delete";

export default function WorkflowManager() {
  const {
    workflow,
    workflows,
    isRunning,
    storageError,
    loadWorkflow,
    createWorkflow,
    renameWorkflow,
    deleteWorkflow,
    saveWorkflow,
  } = useWorkflowStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [action, setAction] = useState<Action>("New");
  const [name, setName] = useState("");
  const deleting = action === "Delete";

  function open(next: Action) {
    setAction(next);
    setName(next === "Rename" ? workflow.name : "");
    dialog.current?.showModal();
    requestAnimationFrame(() => input.current?.select());
  }

  return (
    <div className="workflow-actions flex min-w-0 items-center gap-2">
      <select
        className="toolbar-action w-[clamp(155px,22vw,340px)] truncate"
        aria-label="Select workflow"
        value={workflow.id}
        disabled={isRunning}
        onChange={(event) => loadWorkflow(event.target.value)}
      >
        {workflows.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </select>
      <button
        className="toolbar-action"
        disabled={isRunning}
        title="Rename workflow"
        aria-label="Rename workflow"
        onClick={() => open("Rename")}
      >
        <Pencil size={15} />
      </button>
      <button className="toolbar-action" disabled={isRunning} onClick={() => open("New")}>
        <Plus size={15} />
        New
      </button>
      <button
        className="toolbar-action"
        disabled={isRunning}
        onClick={saveWorkflow}
        title="Save this workflow in this browser. Apply node edits with Save Changes first."
        aria-label="Save workflow"
      >
        {storageError ? (
          <>
            <Save size={15} />
            Save
          </>
        ) : (
          <>
            <Check size={15} className="text-emerald-400" />
            Saved
          </>
        )}
      </button>
      <button
        className="toolbar-action"
        disabled={isRunning || workflows.length <= 1}
        title="Delete workflow"
        aria-label="Delete workflow"
        onClick={() => open("Delete")}
      >
        <Trash2 size={15} />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="workflow-title"
        className="m-auto w-96 rounded-xl border border-border bg-surface p-6 text-foreground shadow-xl backdrop:bg-black/60"
      >
        <form
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (isRunning || (!deleting && !name.trim())) return;
            if (deleting) deleteWorkflow(workflow.id);
            else if (action === "New") createWorkflow(name);
            else renameWorkflow(name);
            dialog.current?.close();
          }}
        >
          <h2 id="workflow-title" className="text-lg font-semibold">
            {action} workflow
          </h2>
          {deleting ? (
            <p className="text-sm break-words">Delete “{workflow.name}”? This cannot be undone.</p>
          ) : (
            <label className="grid gap-2 text-sm">
              Workflow name
              <input
                ref={input}
                required
                className="rounded-lg border border-border bg-background p-2 outline-primary"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="toolbar-action"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button
              disabled={isRunning || (!deleting && !name.trim())}
              className={`rounded-lg px-4 py-2 text-sm text-white disabled:opacity-40 ${deleting ? "bg-red-600" : "bg-primary"}`}
            >
              {deleting ? "Delete" : action === "New" ? "Create" : "Rename"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
