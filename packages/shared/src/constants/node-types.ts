export const NODE_TYPES = {
  MANUAL_TRIGGER: "MANUAL_TRIGGER",
  MOCK_REQUEST: "MOCK_REQUEST",
  CONDITION: "CONDITION",
  TRANSFORM: "TRANSFORM",
  OUTPUT: "OUTPUT",
} as const;
// We are defining these type of Objects to centralise the varisbles(to make them rusable).....less chances of spelling mistakes

export type NodeType = (typeof NODE_TYPES)[keyof typeof NODE_TYPES];
/// type NodeType =   "MANUAL_TRIGGER"| "MOCK_REQUEST"|"CONDITION"| "TRANSFORM" | "OUTPUT";...................type lets us define our own variables....here this variable NodeTypes can have only these 5 values
