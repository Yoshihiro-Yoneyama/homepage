import type { components } from "./schema";

export type Problem = components["schemas"]["Problem"];
export type ProblemCode = Problem["code"];

export function hasProblemCode(error: unknown, code: ProblemCode): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
