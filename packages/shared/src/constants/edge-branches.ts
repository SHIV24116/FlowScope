export const EDGE_BRANCHES = {
  ALWAYS: "ALWAYS",
  TRUE: "TRUE",
  FALSE: "FALSE",
} as const;

export type EdgeBranch = (typeof EDGE_BRANCHES)[keyof typeof EDGE_BRANCHES];
