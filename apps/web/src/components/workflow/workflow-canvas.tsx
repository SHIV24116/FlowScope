import { useMemo } from "react";

import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useNodesState,
} from "@xyflow/react";

import type { NodeTypes } from "@xyflow/react";

import CustomNode from "@/components/nodes/custom-node";

import { useWorkflowStore } from "@/store/workflow-store";

import { toFlowNodes, toFlowEdges } from "@/lib/flow-adapter";

import type { FlowNode } from "@/lib/flow-adapter";

const nodeTypes: NodeTypes = {
  workflowNode: CustomNode,
};

export default function WorkflowCanvas() {
  const workflow = useWorkflowStore((state) => state.workflow);

  const selectNode = useWorkflowStore((state) => state.selectNode);

  const updateNodePosition = useWorkflowStore((state) => state.updateNodePosition);

  const [nodes, , onNodesChange] = useNodesState<FlowNode>(toFlowNodes(workflow.nodes));

  const edges = useMemo(() => toFlowEdges(workflow.edges), [workflow.edges]);

  return (
    <section className="relative min-h-0 min-w-0 flex-1 bg-background">
      <ReactFlow<FlowNode>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onNodeClick={(_, node) => selectNode(node.id)}
        onPaneClick={() => selectNode(null)}
        onNodeDragStop={(_, node) => {
          updateNodePosition(node.id, node.position);
        }}
        nodesDraggable
        nodesConnectable={false}
        edgesReconnectable={false}
        deleteKeyCode={null}
        minZoom={0.2}
        maxZoom={2}
        fitView
        fitViewOptions={{
          padding: 0.15,
          maxZoom: 1,
        }}
        forceColorMode="dark"
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="#3f3f46" />

        <Controls showInteractive={false} />

        <MiniMap
          pannable
          zoomable
          nodeColor="#8b5cf6"
          maskColor="rgba(9, 9, 11, 0.75)"
          style={{
            backgroundColor: "#18181b",
            width: 150,
            height: 100,
          }}
        />
      </ReactFlow>
    </section>
  );
}
