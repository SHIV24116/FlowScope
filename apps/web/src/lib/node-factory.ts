import { NODE_TYPES } from "@flowscope/shared";

import type { NodeType, NodePosition, WorkflowNode } from "@flowscope/shared";

export const NODE_DRAG_TYPE = "application/flowscope-node";

export function createWorkflowNode(type: NodeType, position: NodePosition): WorkflowNode {
  const id = crypto.randomUUID();

  switch (type) {
    case NODE_TYPES.MANUAL_TRIGGER:
      return {
        id,
        type,
        label: "Manual Trigger",
        position,
        config: {
          input: {},
        },
      };

    case NODE_TYPES.MOCK_REQUEST:
      return {
        id,
        type,
        label: "Mock Request",
        position,
        config: {
          statusCode: 200,
          response: {
            success: true,
          },
        },
      };

    case NODE_TYPES.CONDITION:
      return {
        id,
        type,
        label: "Condition",
        position,
        config: {
          field: "success",
          operator: "EQUALS",
          value: true,
        },
      };

    case NODE_TYPES.TRANSFORM:
      return {
        id,
        type,
        label: "Transform",
        position,
        config: {
          mapping: {
            result: "success",
          },
        },
      };

    case NODE_TYPES.OUTPUT:
      return {
        id,
        type,
        label: "Output",
        position,
        config: {
          message: "Workflow completed successfully",
        },
      };
  }
}
