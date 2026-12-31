import { describe, expect, it } from "vitest";

import { calculateRetryDelay, isRetryableError, shouldRetry } from "../src/index.js";

const policy = {
  maxAttempts: 3,
  initialDelayMs: 100,
  backoffMultiplier: 2,
  maxDelayMs: 500,
};

const temporaryError = {
  code: "HTTP_503",
  message: "Service unavailable",
};

const permanentError = {
  code: "HTTP_404",
  message: "Not found",
};

describe("Retry Policy", () => {
  // Test 1
  it("should identify retryable errors", () => {
    expect(isRetryableError(temporaryError)).toBe(true);
    expect(isRetryableError(permanentError)).toBe(false);

    expect(
      isRetryableError({
        code: "REQUEST_TIMEOUT",
        message: "Timeout",
      }),
    ).toBe(true);
  });

  // Test 2
  it("should calculate exponential backoff", () => {
    expect(calculateRetryDelay(policy, 1)).toBe(100);
    expect(calculateRetryDelay(policy, 2)).toBe(200);
    expect(calculateRetryDelay(policy, 3)).toBe(400);
  });

  // Test 3
  it("should respect the maximum delay", () => {
    expect(calculateRetryDelay(policy, 4)).toBe(500);
    expect(calculateRetryDelay(policy, 5)).toBe(500);
  });

  // Test 4
  it("should retry only when permitted", () => {
    expect(shouldRetry(policy, 1, temporaryError)).toBe(true);
    expect(shouldRetry(policy, 3, temporaryError)).toBe(false);
    expect(shouldRetry(policy, 1, permanentError)).toBe(false);
    expect(shouldRetry(undefined, 1, temporaryError)).toBe(false);
  });
});
