import { problemOf } from "./problem";

const MAX_RETRIES = 2;

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) {
    return false;
  }
  const problem = problemOf(error);
  return problem === undefined || problem.code === "INTERNAL_ERROR";
}

export function retryDelay(attemptIndex: number): number {
  return 500 * 2 ** attemptIndex;
}
