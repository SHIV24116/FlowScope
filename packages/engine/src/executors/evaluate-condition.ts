import type { ConditionConfig, JsonObject } from "@flowscope/shared";

export function evaluateCondition(input: JsonObject, config: ConditionConfig): boolean {
  const { field, operator, value } = config;

  // Check whether the field exists
  if (!Object.hasOwn(input, field)) {
    throw new Error(`Field "${field}" does not exist in input.`);
  }

  const actualValue = input[field];

  // Equality comparisons
  switch (operator) {
    case "EQUALS":
      return actualValue === value;

    case "NOT_EQUALS":
      return actualValue !== value;
  }

  // Numeric validation
  if (typeof actualValue !== "number" || typeof value !== "number") {
    throw new Error(`Operator "${operator}" requires numeric values.`);
  }

  // Numeric comparisons
  switch (operator) {
    case "GREATER_THAN":
      return actualValue > value;

    case "LESS_THAN":
      return actualValue < value;

    case "GREATER_THAN_OR_EQUAL":
      return actualValue >= value;

    case "LESS_THAN_OR_EQUAL":
      return actualValue <= value;

    default:
      throw new Error(`Unsupported operator: ${operator}`);
  }
}
