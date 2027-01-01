import { NODE_TYPES } from "@flowscope/shared";

import type {
  WorkflowNode,
  JsonObject,
  JsonPrimitive,
  ConditionOperator,
  MockRequestConfig,
} from "@flowscope/shared";

export const conditionOperators: ConditionOperator[] = [
  "EQUALS",
  "NOT_EQUALS",
  "GREATER_THAN",
  "LESS_THAN",
  "GREATER_THAN_OR_EQUAL",
  "LESS_THAN_OR_EQUAL",
];

// Read a form field.
function read(data: FormData, key: string): string {
  return String(data.get(key) ?? "").trim();
}

// Parse JSON objects.
function parseObject(value: string): JsonObject {
  let parsed: unknown;

  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("Invalid JSON format.");
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Expected a JSON object.");
  }

  return parsed as JsonObject;
}

// Parse a condition value.
function parseValue(value: string): JsonPrimitive {
  if (value === "") {
    throw new Error("Comparison value is required.");
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(value);
  } catch {
    return value;
  }

  if (
    parsed === null ||
    typeof parsed === "string" ||
    typeof parsed === "boolean" ||
    (typeof parsed === "number" && Number.isFinite(parsed))
  ) {
    return parsed;
  }

  throw new Error("Use a string, number, boolean or null.");
}

// Validate numeric inputs.
function readNumber(data: FormData, key: string, min: number, max: number, integer = true): number {
  const raw = read(data, key);
  const value = Number(raw);

  if (
    raw === "" ||
    !Number.isFinite(value) ||
    (integer && !Number.isInteger(value)) ||
    value < min ||
    value > max
  ) {
    throw new Error(`${key} must be between ${min} and ${max}.`);
  }

  return value;
}

// Convert form values into a workflow node.
export function parseNodeConfig(node: WorkflowNode, data: FormData): WorkflowNode {
  const label = read(data, "label");

  if (!label) {
    throw new Error("Node name is required.");
  }

  switch (node.type) {
    case NODE_TYPES.MANUAL_TRIGGER:
      return {
        ...node,
        label,
        config: {
          input: parseObject(read(data, "input")),
        },
      };

    case NODE_TYPES.MOCK_REQUEST: {
      const config: MockRequestConfig = {
        statusCode: readNumber(data, "statusCode", 100, 599),

        response: parseObject(read(data, "response")),
      };

      if (read(data, "timeoutMs") !== "") {
        config.timeoutMs = readNumber(data, "timeoutMs", 1, 60000);
      }

      if (data.has("enableRetry")) {
        const initialDelayMs = readNumber(data, "initialDelayMs", 0, 60000);

        config.retryPolicy = {
          maxAttempts: readNumber(data, "maxAttempts", 1, 10),

          initialDelayMs,

          backoffMultiplier: readNumber(data, "backoffMultiplier", 1, 10, false),

          maxDelayMs: readNumber(data, "maxDelayMs", initialDelayMs, 60000),
        };
      }

      if (data.has("enableSimulation")) {
        config.failureSimulation = {
          failFirstAttempts: readNumber(data, "failFirstAttempts", 0, Number.MAX_SAFE_INTEGER),

          failureStatusCode: readNumber(data, "failureStatusCode", 400, 599),

          latencyMs: readNumber(data, "latencyMs", 0, 60000),
        };
      }

      return {
        ...node,
        label,
        config,
      };
    }

    case NODE_TYPES.CONDITION: {
      const field = read(data, "field");

      const operator = conditionOperators.find((entry) => entry === read(data, "operator"));

      const value = parseValue(read(data, "value"));

      if (!field || !operator) {
        throw new Error("Field and operator are required.");
      }

      if (operator !== "EQUALS" && operator !== "NOT_EQUALS" && typeof value !== "number") {
        throw new Error("This operator requires a numeric value.");
      }

      return {
        ...node,
        label,
        config: {
          field,
          operator,
          value,
        },
      };
    }

    case NODE_TYPES.TRANSFORM: {
      const mapping = parseObject(read(data, "mapping"));

      if (
        Object.keys(mapping).length === 0 ||
        Object.entries(mapping).some(
          ([key, value]) => !key.trim() || typeof value !== "string" || !value.trim(),
        )
      ) {
        throw new Error("Mapping requires valid field names.");
      }

      return {
        ...node,
        label,
        config: {
          mapping: mapping as Record<string, string>,
        },
      };
    }

    case NODE_TYPES.OUTPUT: {
      const message = read(data, "message");

      if (!message) {
        throw new Error("Output message is required.");
      }

      return {
        ...node,
        label,
        config: {
          message,
        },
      };
    }
  }
}
