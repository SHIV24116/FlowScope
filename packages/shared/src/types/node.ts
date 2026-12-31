import type { NODE_TYPES, NodeType } from "../constants/node-types.js";

export type JsonPrimitive = string | number | boolean | null; //	Defines basic JSON values
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }; //Allows nested objects and arrays
export type JsonObject = Record<string, JsonValue>; //	Defines JSON object structures

import type { FailureSimulation, RetryPolicy } from "./retry.js";

export interface NodePosition {
  x: number;
  y: number;
}

export interface BaseNode<T extends NodeType, C> {
  ////	Defines common properties of all nodes
  id: string;
  type: T;
  label: string;
  position: NodePosition;
  config: C;
}

export interface ManualTriggerConfig {
  //Defines initial workflow input
  input: JsonObject;
}

export interface MockRequestConfig {
  statusCode: number;
  response: JsonObject;
  retryPolicy?: RetryPolicy;
  failureSimulation?: FailureSimulation;
  timeoutMs?: number;
}

export type ConditionOperator =
  | "EQUALS"
  | "NOT_EQUALS"
  | "GREATER_THAN"
  | "LESS_THAN"
  | "GREATER_THAN_OR_EQUAL"
  | "LESS_THAN_OR_EQUAL";

export interface ConditionConfig {
  //Defines comparison rules
  field: string;
  operator: ConditionOperator;
  value: JsonPrimitive;
}

export interface TransformConfig {
  //	Defines data field mappings
  mapping: Record<string, string>;
}

export interface OutputConfig {
  //Defines output messages
  message: string;
}

export type ManualTriggerNode = BaseNode<typeof NODE_TYPES.MANUAL_TRIGGER, ManualTriggerConfig>; //Combines common properties with specific configurations
export type MockRequestNode = BaseNode<typeof NODE_TYPES.MOCK_REQUEST, MockRequestConfig>;
export type ConditionNode = BaseNode<typeof NODE_TYPES.CONDITION, ConditionConfig>;
export type TransformNode = BaseNode<typeof NODE_TYPES.TRANSFORM, TransformConfig>;
export type OutputNode = BaseNode<typeof NODE_TYPES.OUTPUT, OutputConfig>;

export type WorkflowNode =
  ManualTriggerNode | MockRequestNode | ConditionNode | TransformNode | OutputNode; //	Combines all supported node types into one union
