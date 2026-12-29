import type { WorkflowNode, WorkflowEdge } from "@flowscope/shared";

export interface WorkflowGraph {
  nodeMap: Map<string, WorkflowNode>;
  adjacencyList: Map<string, WorkflowEdge[]>;
  reverseAdjacencyList: Map<string, WorkflowEdge[]>;
  inDegree: Map<string, number>;
}

// Property             	Key	           Value
// nodeMap	               Node ID  	Complete node object
// adjacencyList	       Node ID  	Outgoing edges
// reverseAdjacencyList 	Node ID	    Incoming edges
// inDegree             	Node ID  	Number of incoming edges

export interface TopologicalSortResult {
  sortedOrder: string[];
  hasCycle: boolean;
}
