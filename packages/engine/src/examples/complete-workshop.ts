import { EDGE_BRANCHES, NODE_TYPES } from "@flowscope/shared";

import type { Workflow } from "@flowscope/shared";

import { workshopRegistrationWorkflow } from "./workshop-registration.js";

export const completeWorkshopWorkflow: Workflow = {
  ...workshopRegistrationWorkflow,

  id: "workflow-003",

  name: "Complete Workshop Registration",

  description: "Workshop registration using all five node types.",

  nodes: [
    ...workshopRegistrationWorkflow.nodes.map((node) => {
      if (node.id === "email" || node.id === "success") {
        return {
          ...node,
          position: {
            ...node.position,
            y: node.position.y + 150,
          },
        };
      }

      return node;
    }),

    {
      id: "transform",
      type: NODE_TYPES.TRANSFORM,
      label: "Transform Reservation Data",
      position: { x: 100, y: 450 },
      config: {
        mapping: {
          bookingId: "reservationId",
          seat: "seatNumber",
          confirmed: "reserved",
        },
      },
    },
  ],

  edges: [
    ...workshopRegistrationWorkflow.edges.filter((edge) => edge.id !== "edge-4"),

    {
      id: "edge-6",
      source: "reservation",
      target: "transform",
      branch: EDGE_BRANCHES.ALWAYS,
    },

    {
      id: "edge-7",
      source: "transform",
      target: "email",
      branch: EDGE_BRANCHES.ALWAYS,
    },
  ],
};
