export interface RetryPolicy {
  maxAttempts: number;
  initialDelayMs: number;
  backoffMultiplier: number;
  maxDelayMs: number;
}

export interface FailureSimulation {
  failFirstAttempts: number;
  failureStatusCode: number;
  latencyMs: number;
}
