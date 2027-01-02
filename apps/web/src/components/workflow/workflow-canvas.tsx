import { useEffect, useRef, useState, type DragEvent } from "react";
import { Trash2 } from "lucide-react";

import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
} from "@xyflow/react";

import type { NodeTypes, Connection, Edge } from "@xyflow/react";

import { NODE_TYPES } from "@flowscope/shared";

import CustomNode from "@/components/nodes/custom-node";

import { useWorkflowStore, visibleWorkflow } from "@/store/workflow-store";

import { toFlowNodes, toFlowEdges } from "@/lib/flow-adapter";

import type { FlowNode } from "@/lib/flow-adapter";

import { NODE_DRAG_TYPE } from "@/lib/node-factory";

const nodeTypes: NodeTypes = {
  workflowNode: CustomNode,
};

export default function WorkflowCanvas() {
  const workflow = useWorkflowStore(visibleWorkflow);

  const selectNode = useWorkflowStore((state) => state.selectNode);

  const addNode = useWorkflowStore((state) => state.addNode);

  const addEdge = useWorkflowStore((state) => state.addEdge);

  const deleteElements = useWorkflowStore((state) => state.deleteElements);

  const moveNodes = useWorkflowStore((state) => state.moveNodes);

  const locked = useWorkflowStore((state) => state.isRunning || state.historyOpen);

  const { screenToFlowPosition, deleteElements: removeFromCanvas } = useReactFlow<FlowNode>();
  const canvas = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);

  // Wait for the flex layout to finish before React Flow measures its viewport.
  useEffect(() => {
    const container = canvas.current;
    if (!container) return;

    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0 && entry.contentRect.height > 0) {
        setReady(true);
        observer.disconnect();
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Manage visual nodes.
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(toFlowNodes(workflow.nodes));

  // Manage visual edges.
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(toFlowEdges(workflow.edges));
  const selectedEdges = edges.filter((edge) => edge.selected);

  // Restore controlled React Flow data without resetting canvas zoom or pan.
  useEffect(
    () =>
      useWorkflowStore.subscribe((next, prev) => {
        if (next.restoreVersion === prev.restoreVersion) return;
        setNodes(
          toFlowNodes(next.workflow.nodes).map((node) => ({
            ...node,
            selected: node.id === next.selectedNodeId,
          })),
        );
        setEdges(toFlowEdges(next.workflow.edges));
      }),
    [setNodes, setEdges],
  );

  // Handle new connections.
  function handleConnect(connection: Connection) {
    const newEdge = addEdge(connection);

    if (!newEdge) {
      return;
    }

    setEdges((currentEdges) => [...currentEdges, ...toFlowEdges([newEdge])]);
  }

  // Synchronise deletion with Zustand.
  function handleDelete({
    nodes: deletedNodes,
    edges: deletedEdges,
  }: {
    nodes: FlowNode[];
    edges: Edge[];
  }) {
    const nodeIds = deletedNodes.map((node) => node.id);

    const edgeIds = deletedEdges.map((edge) => edge.id);

    deleteElements(nodeIds, edgeIds);
  }

  // Allow dragging from the sidebar.
  function handleDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();

    event.dataTransfer.dropEffect = locked ? "none" : "copy";
  }

  // Create a node at the drop position.
  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();

    if (locked) {
      return;
    }

    const draggedType = event.dataTransfer.getData(NODE_DRAG_TYPE);

    const type = Object.values(NODE_TYPES).find((value) => value === draggedType);

    if (!type) {
      return;
    }

    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    const newNode = addNode(type, {
      x: position.x - 125,
      y: position.y - 55,
    });

    if (!newNode) {
      return;
    }

    // Select the newly created node.
    setNodes((currentNodes) => [
      ...currentNodes.map((node) => ({
        ...node,
        selected: false,
      })),

      ...toFlowNodes([newNode]).map((node) => ({
        ...node,
        selected: true,
      })),
    ]);

    // Clear previously selected edges.
    setEdges((currentEdges) =>
      currentEdges.map((edge) => ({
        ...edge,
        selected: false,
      })),
    );
  }

  return (
    <section
      ref={canvas}
      className="relative h-full min-h-48 min-w-0 flex-1 bg-background"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {ready && (
        <ReactFlow<FlowNode, Edge>
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={handleConnect}
          onDelete={handleDelete}
          onNodeClick={(_, node) => selectNode(node.id)}
          onEdgeClick={() => selectNode(null)}
          onPaneClick={() => selectNode(null)}
          onNodeDragStop={(_, node, group) => moveNodes(group.length ? group : [node])}
          onSelectionDragStop={(_, group) => moveNodes(group)}
          nodesDraggable={!locked}
          nodesConnectable={!locked}
          connectOnClick
          connectionRadius={36}
          edgesReconnectable={false}
          deleteKeyCode={locked ? null : ["Backspace", "Delete"]}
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
      )}
      {!locked && selectedEdges.length > 0 && (
        <button
          type="button"
          disabled={locked}
          onClick={() => void removeFromCanvas({ edges: selectedEdges })}
          className="absolute top-3 right-3 z-10 flex items-center gap-2 rounded-lg border border-red-400/50 bg-zinc-950 px-3 py-2 text-sm font-medium text-red-300 shadow-lg hover:bg-red-950 focus-visible:outline-2 focus-visible:outline-red-300 disabled:opacity-50"
        >
          <Trash2 size={16} aria-hidden="true" />
          {selectedEdges.length === 1
            ? "Delete connection"
            : `Delete ${selectedEdges.length} connections`}
        </button>
      )}
    </section>
  );
}
