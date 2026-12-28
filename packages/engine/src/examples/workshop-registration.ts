import { EDGE_BRANCHES, NODE_TYPES } from "@flowscope/shared";
import type { Workflow } from "@flowscope/shared";

export const workshopRegistrationWorkflow: Workflow = {
  id: "workflow-001",
  name: "Workshop Registration",
  description: "Register students for a robotics workshop",

  nodes: [
    // 1. Registration trigger
    {
      id: "trigger",
      type: NODE_TYPES.MANUAL_TRIGGER,
      label: "Student Registration",
      position: { x: 300, y: 0 },
      config: {
        input: {
          studentId: "STU-101",
          name: "Shivendra",
          age: 21,
          email: "shivendra@example.com",
        },
      },
    },

    // 2. Eligibility check
    {
      id: "eligibility",
      type: NODE_TYPES.CONDITION,
      label: "Check Eligibility",
      position: { x: 300, y: 150 },
      config: {
        field: "age",
        operator: "GREATER_THAN_OR_EQUAL",
        value: 18,
      },
    },

    // 3. Seat reservation
    {
      id: "reservation",
      type: NODE_TYPES.MOCK_REQUEST,
      label: "Reserve Seat",
      position: { x: 100, y: 300 },
      config: {
        statusCode: 200,
        response: {
          reservationId: "RES-001",
          reserved: true,
          seatNumber: 42,
        },
      },
    },

    // 4. Confirmation email
    {
      id: "email",
      type: NODE_TYPES.MOCK_REQUEST,
      label: "Send Confirmation Email",
      position: { x: 100, y: 450 },
      config: {
        statusCode: 200,
        response: {
          emailSent: true,
          messageId: "MSG-001",
        },
      },
    },

    // 5. Successful registration
    {
      id: "success",
      type: NODE_TYPES.OUTPUT,
      label: "Registration Successful",
      position: { x: 100, y: 600 },
      config: {
        message: "Workshop registration completed successfully.",
      },
    },

    // 6. Waitlist
    {
      id: "waitlist",
      type: NODE_TYPES.OUTPUT,
      label: "Add to Waitlist",
      position: { x: 500, y: 300 },
      config: {
        message: "Student added to the waitlist.",
      },
    },
  ],

  edges: [
    {
      id: "edge-1",
      source: "trigger",
      target: "eligibility",
      branch: EDGE_BRANCHES.ALWAYS,
    },
    {
      id: "edge-2",
      source: "eligibility",
      target: "reservation",
      branch: EDGE_BRANCHES.TRUE,
    },
    {
      id: "edge-3",
      source: "eligibility",
      target: "waitlist",
      branch: EDGE_BRANCHES.FALSE,
    },
    {
      id: "edge-4",
      source: "reservation",
      target: "email",
      branch: EDGE_BRANCHES.ALWAYS,
    },
    {
      id: "edge-5",
      source: "email",
      target: "success",
      branch: EDGE_BRANCHES.ALWAYS,
    },
  ],
};
