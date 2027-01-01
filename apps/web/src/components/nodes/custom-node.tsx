import { Handle, Position } from "@xyflow/react";

import type { NodeProps } from "@xyflow/react";

import { Zap, Globe, GitBranch, Shuffle, CircleCheck } from "lucide-react";

import { NODE_TYPES, EDGE_BRANCHES } from "@flowscope/shared";

import type { FlowNode } from "@/lib/flow-adapter";

import { useWorkflowStore, visibleWorkflow, visibleSnapshot } from "@/store/workflow-store";

import { cn } from "@/lib/utils";

const nodeStyles = {
  MANUAL_TRIGGER: {
    icon: Zap,
    title: "Trigger",
    color: "text-amber-400",
    background: "bg-amber-400/10",
  },

  MOCK_REQUEST: {
    icon: Globe,
    title: "Mock Request",
    color: "text-blue-400",
    background: "bg-blue-400/10",
  },

  CONDITION: {
    icon: GitBranch,
    title: "Condition",
    color: "text-purple-400",
    background: "bg-purple-400/10",
  },

  TRANSFORM: {
    icon: Shuffle,
    title: "Transform",
    color: "text-cyan-400",
    background: "bg-cyan-400/10",
  },

  OUTPUT: {
    icon: CircleCheck,
    title: "Output",
    color: "text-emerald-400",
    background: "bg-emerald-400/10",
  },
};

export default function CustomNode({ id, data }: NodeProps<FlowNode>) {
  const selected = useWorkflowStore((state) => state.selectedNodeId === id);

  const result = useWorkflowStore((state) =>
    visibleSnapshot(state)?.execution.nodeResults.find((entry) => entry.nodeId === id),
  );

  const label = useWorkflowStore(
    (state) => visibleWorkflow(state).nodes.find((node) => node.id === id)?.label ?? data.label,
  );

  const style = nodeStyles[data.nodeType];

  const Icon = style.icon;

  const isTrigger = data.nodeType === NODE_TYPES.MANUAL_TRIGGER;
  const isOutput = data.nodeType === NODE_TYPES.OUTPUT;
  const isCondition = data.nodeType === NODE_TYPES.CONDITION;

  const status = result?.status ?? "PENDING";

  return (
    <div
      className={cn(
        "w-[250px] rounded-xl border bg-surface p-4 shadow-lg transition-colors",
        "border-zinc-700",
        status === "SUCCESS" && "border-emerald-500/70",
        status === "FAILED" && "border-red-500",
        status === "BLOCKED" && "border-amber-500/60",
        status === "SKIPPED" && "opacity-50",
        selected && "ring-2 ring-primary ring-offset-3 ring-offset-background",
      )}
    >
      {/* Incoming connection */}

      {!isTrigger && <Handle type="target" position={Position.Top} className="workflow-handle" />}

      {/* Node header */}

      <div className="flex items-center gap-3">
        <div className={cn("rounded-lg p-2", style.background)}>
          <Icon size={20} className={style.color} />
        </div>

        <div className="min-w-0">
          <p className={cn("text-[10px] font-semibold tracking-wider uppercase", style.color)}>
            {style.title}
          </p>

          <p className="mt-1 truncate text-sm font-semibold" title={label}>
            {label}
          </p>
        </div>
      </div>

      {/* Execution status */}

      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              status === "PENDING" && "bg-zinc-500",
              status === "SUCCESS" && "bg-emerald-500",
              status === "FAILED" && "bg-red-500",
              status === "BLOCKED" && "bg-amber-500",
              status === "SKIPPED" && "bg-zinc-500",
              status === "RUNNING" && "animate-pulse bg-blue-500",
            )}
          />

          <span className="text-[11px] font-medium text-muted">
            {status}
            {result?.reused && " · REUSED"}
          </span>
        </div>

        {result?.durationMs != null && (
          <span className="text-[11px] text-muted">{result.durationMs} ms</span>
        )}
      </div>

      {/* Normal outgoing connection */}

      {!isOutput && !isCondition && (
        <Handle type="source" position={Position.Bottom} className="workflow-handle" />
      )}

      {/* Conditional outgoing connections */}

      {isCondition && (
        <>
          <Handle
            id={EDGE_BRANCHES.TRUE}
            type="source"
            position={Position.Bottom}
            className="workflow-handle true-handle"
            style={{ left: "25%" }}
          />

          <Handle
            id={EDGE_BRANCHES.FALSE}
            type="source"
            position={Position.Bottom}
            className="workflow-handle false-handle"
            style={{ left: "75%" }}
          />
        </>
      )}
    </div>
  );
}
