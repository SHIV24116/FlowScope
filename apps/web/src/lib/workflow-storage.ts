import { EDGE_BRANCHES, NODE_TYPES, type Workflow } from "@flowscope/shared";

const key = "flowscope-workflows-v1";

export interface WorkflowLibrary {
  workflows: Workflow[];
  activeWorkflowId: string;
}

function hasId(item: { id: string }) {
  return typeof item?.id === "string" && item.id.trim().length > 0;
}

// Drafts can be disconnected or empty while the user is editing.
export function isDraft(workflow: Workflow) {
  if (
    !hasId(workflow) ||
    typeof workflow.name !== "string" ||
    !workflow.name.trim() ||
    !Array.isArray(workflow.nodes) ||
    !Array.isArray(workflow.edges)
  )
    return false;

  const ids = new Set(workflow.nodes.map((node) => node?.id));
  return (
    ids.size === workflow.nodes.length &&
    workflow.nodes.every(
      (node) =>
        hasId(node) &&
        Object.values(NODE_TYPES).includes(node.type) &&
        typeof node.label === "string" &&
        Number.isFinite(node.position?.x) &&
        Number.isFinite(node.position?.y) &&
        node.config !== null &&
        typeof node.config === "object" &&
        !Array.isArray(node.config),
    ) &&
    new Set(workflow.edges.map((edge) => edge?.id)).size === workflow.edges.length &&
    workflow.edges.every(
      (edge) =>
        hasId(edge) &&
        ids.has(edge.source) &&
        ids.has(edge.target) &&
        Object.values(EDGE_BRANCHES).includes(edge.branch),
    )
  );
}

export function loadWorkflowLibrary(): WorkflowLibrary | null {
  const raw = localStorage.getItem(key);
  if (raw === null) return null;
  const library: WorkflowLibrary = JSON.parse(raw);
  const workflows = library?.workflows;
  if (
    !Array.isArray(workflows) ||
    !workflows.every(isDraft) ||
    new Set(workflows.map((w) => w.id)).size !== workflows.length ||
    !workflows.some((w) => w.id === library.activeWorkflowId)
  ) {
    throw new Error("Invalid workflow library");
  }
  return library;
}

export function saveWorkflowLibrary(library: WorkflowLibrary) {
  localStorage.setItem(key, JSON.stringify(library));
}
