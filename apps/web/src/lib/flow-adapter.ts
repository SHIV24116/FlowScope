import { MarkerType } from "@xyflow/react";

import type { Node, Edge } from "@xyflow/react";

import type { WorkflowNode, WorkflowEdge, NodeType } from "@flowscope/shared";

import { EDGE_BRANCHES } from "@flowscope/shared";

export type FlowNodeData = {
  label: string;
  nodeType: NodeType;
};

export type FlowNode = Node<FlowNodeData, "workflowNode">;

// Convert engine nodes into React Flow nodes.
export function toFlowNodes(nodes: WorkflowNode[]): FlowNode[] {
  return nodes.map((node) => ({
    id: node.id,

    type: "workflowNode",

    position: {
      x: node.position.x,
      y: node.position.y,
    },

    data: {
      label: node.label,
      nodeType: node.type,
    },
  }));
}

// Convert engine edges into React Flow edges.
export function toFlowEdges(edges: WorkflowEdge[]): Edge[] {
  return edges.map((edge) => {
    const isTrue = edge.branch === EDGE_BRANCHES.TRUE;
    const isFalse = edge.branch === EDGE_BRANCHES.FALSE;

    const color = isTrue ? "#22c55e" : isFalse ? "#ef4444" : "#71717a";

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,

      sourceHandle: isTrue || isFalse ? edge.branch : null,

      type: "smoothstep",
      // Widen the invisible hit area without thickening the visible line.
      interactionWidth: 40,

      label: isTrue || isFalse ? edge.branch : undefined,

      style: {
        stroke: color,
        strokeWidth: 2,
      },

      labelStyle: {
        fill: color,
        fontSize: 11,
        fontWeight: 600,
      },

      labelBgStyle: {
        fill: "#111113",
      },

      labelBgPadding: [8, 4],
      labelBgBorderRadius: 5,

      markerEnd: {
        type: MarkerType.ArrowClosed,
        color,
      },
    };
  });
}
