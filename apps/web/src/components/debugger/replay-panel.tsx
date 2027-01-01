import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { WorkflowNode } from "@flowscope/shared";
import { parseNodeConfig } from "@/lib/parse-node-config";
import { useWorkflowStore } from "@/store/workflow-store";
import MockRequestFields from "./mock-request-fields";

export default function ReplayPanel({ node }: { node: WorkflowNode }) {
  const { replay, isRunning, viewedRun } = useWorkflowStore();
  const [message, setMessage] = useState("");
  if (
    node.type !== "MOCK_REQUEST" ||
    viewedRun?.execution.nodeResults.filter((r) => r.status === "FAILED").length !== 1
  )
    return <p className="text-sm text-muted">Replay requires exactly one failed Mock Request.</p>;
  return (
    <details className="editor-section">
      <summary>Fix &amp; replay</summary>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          try {
            const data = new FormData(event.currentTarget);
            data.set("label", node.label);
            const updated = parseNodeConfig(node, data);
            if (updated.type === "MOCK_REQUEST") {
              setMessage("");
              void replay(node.id, updated.config);
            }
          } catch (error) {
            setMessage(error instanceof Error ? error.message : "Invalid configuration");
          }
        }}
      >
        <fieldset disabled={isRunning} className="space-y-4">
          <p className="text-xs leading-5 text-muted">
            Changes apply only to this replay. The editor and saved run stay unchanged.
          </p>
          <MockRequestFields config={node.config} />
          {message && (
            <p role="alert" className="text-sm text-red-400">
              {message}
            </p>
          )}
          <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium hover:bg-primary-hover disabled:opacity-50">
            <RotateCcw size={15} />
            {isRunning ? "Replaying…" : "Replay from here"}
          </button>
        </fieldset>
      </form>
    </details>
  );
}
