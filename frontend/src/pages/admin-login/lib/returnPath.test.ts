import { expect, test } from "vitest";
import { returnPath } from "./returnPath";

test.each([
  ["/admin/posts/abc?minPosition=3", "/admin/posts/abc?minPosition=3"],
  ["/admin", "/admin"],
  [null, "/admin"],
  ["https://evil.example/admin", "/admin"],
  ["//evil.example/admin", "/admin"],
  ["/\\evil.example/admin", "/admin"],
  ["/", "/admin"],
  ["/administrator", "/admin"],
  ["/admin/login", "/admin"],
  ["/admin/../profile", "/admin"],
  ["javascript:alert(1)", "/admin"],
  ["http://[", "/admin"],
  ["https://", "/admin"],
  ["http://a:99999", "/admin"],
])("ログイン後の戻り先 %s は %s にする", (next, expected) => {
  expect(returnPath(next)).toBe(expected);
});
