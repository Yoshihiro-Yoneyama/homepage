import type { components } from "./schema";

export type Problem = components["schemas"]["Problem"];
export type ProblemCode = Problem["code"];

export function hasProblemCode(error: unknown, code: ProblemCode): boolean {
  return problemOf(error)?.code === code;
}

export function problemOf(error: unknown): Problem | undefined {
  return typeof error === "object" && error !== null && "code" in error && "status" in error
    ? (error as Problem)
    : undefined;
}
