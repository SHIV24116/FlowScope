import { Zap, Globe, GitBranch, Shuffle, CircleCheck, Blocks } from "lucide-react";

import { NODE_TYPES } from "@flowscope/shared";

import type { DragEvent } from "react";

import type { NodeType } from "@flowscope/shared";

import { NODE_DRAG_TYPE } from "@/lib/node-factory";

const nodeTypes = [
  {
    type: NODE_TYPES.MANUAL_TRIGGER,
    label: "Manual Trigger",
    description: "Start a workflow",
    icon: Zap,
    color: "text-amber-400",
    background: "bg-amber-400/10",
  },
  {
    type: NODE_TYPES.MOCK_REQUEST,
    label: "Mock Request",
    description: "Simulate an API call",
    icon: Globe,
    color: "text-blue-400",
    background: "bg-blue-400/10",
  },
  {
    type: NODE_TYPES.CONDITION,
    label: "Condition",
    description: "Branch using logic",
    icon: GitBranch,
    color: "text-purple-400",
    background: "bg-purple-400/10",
  },
  {
    type: NODE_TYPES.TRANSFORM,
    label: "Transform",
    description: "Reshape input data",
    icon: Shuffle,
    color: "text-cyan-400",
    background: "bg-cyan-400/10",
  },
  {
    type: NODE_TYPES.OUTPUT,
    label: "Output",
    description: "Return final results",
    icon: CircleCheck,
    color: "text-emerald-400",
    background: "bg-emerald-400/10",
  },
];

export default function NodeLibrary() {
  function handleDragStart(event: DragEvent<HTMLDivElement>, type: NodeType) {
    event.dataTransfer.setData(NODE_DRAG_TYPE, type);
    event.dataTransfer.effectAllowed = "copy";
  }
  return (
    <aside className="node-library w-60 shrink-0 overflow-y-auto border-r border-border bg-surface p-4">
      <div className="mb-3 flex items-center gap-2">
        <Blocks size={17} className="text-muted" />

        <h2 className="text-sm font-semibold">Node Library</h2>
      </div>

      <p className="mb-5 text-xs leading-5 text-muted">
        Drag a node onto the canvas. Connect two nodes by selecting their ports.
      </p>

      <p className="mb-3 text-[11px] font-medium tracking-widest text-muted uppercase">
        Available nodes
      </p>

      <div className="node-options space-y-3">
        {nodeTypes.map((node) => {
          const Icon = node.icon;

          return (
            <div
              key={node.type}
              draggable
              onDragStart={(event) => handleDragStart(event, node.type)}
              className="flex cursor-grab items-center gap-3 rounded-xl border border-border bg-zinc-900/60 p-3 select-none transition-all hover:border-primary/60 hover:bg-surface-hover active:cursor-grabbing"
            >
              <div className={`rounded-lg p-2 ${node.background}`}>
                <Icon size={18} className={node.color} />
              </div>

              <div>
                <p className="text-sm font-medium">{node.label}</p>

                <p className="mt-1 text-xs text-muted">{node.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
