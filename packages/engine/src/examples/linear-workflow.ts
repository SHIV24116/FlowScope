import { EDGE_BRANCHES, NODE_TYPES } from "@flowscope/shared";

import type { Workflow } from "@flowscope/shared";

export const linearWorkflow: Workflow = {
  id: "workflow-002",
  name: "Linear Registration Workflow",

  nodes: [
    {
      id: "trigger",
      type: NODE_TYPES.MANUAL_TRIGGER,
      label: "Student Registration",
      position: { x: 0, y: 0 },
      config: {
        input: {
          studentId: "STU-101",
          name: "Shivendra",
          age: 21,
        },
      },
    },

    {
      id: "reservation",
      type: NODE_TYPES.MOCK_REQUEST,
      label: "Reserve Seat",
      position: { x: 0, y: 150 },
      config: {
        statusCode: 200,
        response: {
          reserved: true,
          reservationId: "RES-001",
        },
      },
    },

    {
      id: "email",
      type: NODE_TYPES.MOCK_REQUEST,
      label: "Send Email",
      position: { x: 0, y: 300 },
      config: {
        statusCode: 200,
        response: {
          emailSent: true,
        },
      },
    },

    {
      id: "output",
      type: NODE_TYPES.OUTPUT,
      label: "Registration Complete",
      position: { x: 0, y: 450 },
      config: {
        message: "Registration completed successfully.",
      },
    },
  ],

  edges: [
    {
      id: "edge-1",
      source: "trigger",
      target: "reservation",
      branch: EDGE_BRANCHES.ALWAYS,
    },
    {
      id: "edge-2",
      source: "reservation",
      target: "email",
      branch: EDGE_BRANCHES.ALWAYS,
    },
    {
      id: "edge-3",
      source: "email",
      target: "output",
      branch: EDGE_BRANCHES.ALWAYS,
    },
  ],
};
