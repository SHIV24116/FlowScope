import type { RetryPolicy, ExecutionError } from "@flowscope/shared";

// Determine whether an error is retryable.
export function isRetryableError(error: ExecutionError): boolean {
  const retryableCodes = [
    "REQUEST_TIMEOUT",
    "HTTP_408",
    "HTTP_429",
    "HTTP_500",
    "HTTP_502",
    "HTTP_503",
    "HTTP_504",
  ];

  return retryableCodes.includes(error.code);
}

// Calculate exponential backoff delay.
export function calculateRetryDelay(policy: RetryPolicy, attemptNumber: number): number {
  const delay = policy.initialDelayMs * Math.pow(policy.backoffMultiplier, attemptNumber - 1);

  return Math.min(Math.round(delay), policy.maxDelayMs);
}

// Determine whether another attempt should be made.
export function shouldRetry(
  policy: RetryPolicy | undefined,
  attemptNumber: number,
  error: ExecutionError,
): boolean {
  if (!policy) {
    return false;
  }

  if (attemptNumber >= policy.maxAttempts) {
    return false;
  }

  return isRetryableError(error);
}
