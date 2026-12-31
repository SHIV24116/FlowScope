import type { MockRequestConfig } from "@flowscope/shared";

export function simulateFailure(config: MockRequestConfig, attemptNumber: number): number {
  const { failureSimulation, statusCode } = config;

  // No simulation configured.
  if (!failureSimulation) {
    return statusCode;
  }

  // Force failure for the configured number of attempts.
  if (attemptNumber <= failureSimulation.failFirstAttempts) {
    return failureSimulation.failureStatusCode;
  }

  // Return the original response status.
  return statusCode;
}
