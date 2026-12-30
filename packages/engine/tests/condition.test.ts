import { describe, expect, it } from "vitest";

import type { ConditionOperator } from "@flowscope/shared";

import { evaluateCondition } from "../src/index.js";

describe("Condition Evaluation", () => {
  const cases: [ConditionOperator, boolean, boolean, boolean][] = [
    ["EQUALS", false, true, false],
    ["NOT_EQUALS", true, false, true],
    ["GREATER_THAN", false, false, true],
    ["LESS_THAN", true, false, false],
    ["GREATER_THAN_OR_EQUAL", false, true, true],
    ["LESS_THAN_OR_EQUAL", true, true, false],
  ];

  // Tests 1-6
  it.each(cases)("should correctly evaluate %s", (operator, below, equal, above) => {
    const config = {
      field: "age",
      operator,
      value: 18,
    };

    expect(evaluateCondition({ age: 17 }, config)).toBe(below);
    expect(evaluateCondition({ age: 18 }, config)).toBe(equal);
    expect(evaluateCondition({ age: 19 }, config)).toBe(above);
  });

  // Test 7
  it("should reject missing input fields", () => {
    expect(() =>
      evaluateCondition(
        {},
        {
          field: "age",
          operator: "GREATER_THAN",
          value: 18,
        },
      ),
    ).toThrow('Field "age" does not exist in input.');
  });

  // Test 8
  it("should reject non-numeric ordering comparisons", () => {
    expect(() =>
      evaluateCondition(
        { age: "twenty" },
        {
          field: "age",
          operator: "GREATER_THAN",
          value: 18,
        },
      ),
    ).toThrow("requires numeric values");
  });

  // Test 9
  it("should use strict equality", () => {
    const result = evaluateCondition(
      { age: "18" },
      {
        field: "age",
        operator: "EQUALS",
        value: 18,
      },
    );

    expect(result).toBe(false);
  });
});
