import { useState } from "react";

import type { FormEvent } from "react";

import { Save } from "lucide-react";

import { NODE_TYPES } from "@flowscope/shared";

import type { WorkflowNode } from "@flowscope/shared";

import { useWorkflowStore } from "@/store/workflow-store";

import { conditionOperators, parseNodeConfig } from "@/lib/parse-node-config";

import MockRequestFields from "./mock-request-fields";

interface Props {
  node: WorkflowNode;
}

export default function NodeEditor({ node }: Props) {
  const updateNode = useWorkflowStore((state) => state.updateNode);

  const isRunning = useWorkflowStore((state) => state.isRunning);

  const [error, setError] = useState<string | null>(null);

  const [saved, setSaved] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isRunning) {
      return;
    }

    try {
      const data = new FormData(event.currentTarget);

      const updatedNode = parseNodeConfig(node, data);

      updateNode(updatedNode);

      setError(null);
      setSaved(true);
    } catch (error) {
      setSaved(false);

      setError(error instanceof Error ? error.message : "Invalid configuration");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      onChange={() => {
        setSaved(false);
        setError(null);
      }}
      onKeyDown={(event) => event.stopPropagation()}
      noValidate
    >
      <fieldset disabled={isRunning} className="space-y-4">
        {/* Common node name */}

        <label className="editor-field">
          Node Name
          <input className="editor-input" name="label" defaultValue={node.label} />
        </label>

        {/* Manual trigger */}

        {node.type === NODE_TYPES.MANUAL_TRIGGER && (
          <label className="editor-field">
            Input JSON
            <textarea
              className="editor-input"
              name="input"
              spellCheck={false}
              defaultValue={JSON.stringify(node.config.input, null, 2)}
            />
          </label>
        )}

        {/* Mock request */}

        {node.type === NODE_TYPES.MOCK_REQUEST && <MockRequestFields config={node.config} />}

        {/* Condition */}

        {node.type === NODE_TYPES.CONDITION && (
          <>
            <label className="editor-field">
              Field
              <input className="editor-input" name="field" defaultValue={node.config.field} />
            </label>

            <label className="editor-field">
              Operator
              <select className="editor-input" name="operator" defaultValue={node.config.operator}>
                {conditionOperators.map((operator) => (
                  <option key={operator} value={operator}>
                    {operator.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>

            <label className="editor-field">
              Comparison Value
              <input
                className="editor-input"
                name="value"
                defaultValue={JSON.stringify(node.config.value)}
              />
            </label>
          </>
        )}

        {/* Transform */}

        {node.type === NODE_TYPES.TRANSFORM && (
          <label className="editor-field">
            Field Mapping (JSON)
            <textarea
              className="editor-input"
              name="mapping"
              spellCheck={false}
              defaultValue={JSON.stringify(node.config.mapping, null, 2)}
            />
          </label>
        )}

        {/* Output */}

        {node.type === NODE_TYPES.OUTPUT && (
          <label className="editor-field">
            Output Message
            <textarea className="editor-input" name="message" defaultValue={node.config.message} />
          </label>
        )}

        {error && (
          <p role="alert" className="text-xs text-red-400">
            {error}
          </p>
        )}

        {saved && (
          <p role="status" className="text-xs text-emerald-400">
            Changes saved.
          </p>
        )}

        <button
          type="submit"
          disabled={isRunning}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
        >
          <Save size={16} />
          Save Changes
        </button>
      </fieldset>
    </form>
  );
}
