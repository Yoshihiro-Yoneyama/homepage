import { expect, test } from "vitest";
import { retryDelay, shouldRetry } from "./retry";

const problem = (status: number, code: string) => ({ title: code, status, code });

test("backend の予期しないエラーは、2 回までやり直す", () => {
  const error = problem(500, "INTERNAL_ERROR");

  expect(shouldRetry(0, error)).toBe(true);
  expect(shouldRetry(1, error)).toBe(true);
  expect(shouldRetry(2, error)).toBe(false);
});

test("backend につながらないときも、やり直す", () => {
  expect(shouldRetry(0, new TypeError("Failed to fetch"))).toBe(true);
});

test.each([
  ["記事がない", problem(404, "POST_NOT_FOUND")],
  ["ログインが切れた", problem(401, "AUTHENTICATION_REQUIRED")],
  ["回数制限", problem(429, "TOO_MANY_REQUESTS")],
  ["リードモデルの反映待ち", problem(503, "READ_MODEL_LAGGING")],
  ["プロジェクションが止まっている", problem(503, "READ_MODEL_HALTED")],
])("%s は、やり直しても変わらないので、やり直さない", (_, error) => {
  expect(shouldRetry(0, error)).toBe(false);
});

test("やり直すまでの待ち時間は 0.5 秒、1 秒と延ばす", () => {
  expect([retryDelay(0), retryDelay(1)]).toEqual([500, 1000]);
});
