import * as v from "valibot";
import { expect, test } from "vitest";
import { isSamePost, postFormSchema, splitTags, toPostRequest } from "./postForm";

const valid = { title: "はじめての記事", slug: "first-post", tags: "java spring", body: "本文" };

test("タグは空白、カンマ、読点で区切る", () => {
  expect(splitTags(" java, spring、 jooq  ")).toEqual(["java", "spring", "jooq"]);
  expect(toPostRequest(valid).tags).toEqual(["java", "spring"]);
});

test.each([
  ["slug に大文字", { slug: "First-Post" }, "slug"],
  ["slug が短い", { slug: "ab" }, "slug"],
  ["slug の端にハイフン", { slug: "post-" }, "slug"],
  ["タイトルが空白だけ", { title: "   " }, "title"],
  ["タイトルが 101 文字", { title: "あ".repeat(101) }, "title"],
  ["タグが 6 個", { tags: "a b c d e f" }, "tags"],
  ["タグが重なる", { tags: "java java" }, "tags"],
  ["タグが大文字と小文字だけ違う", { tags: "React react" }, "tags"],
  ["本文が空", { body: "" }, "body"],
])("%s は受け付けない", (_, change, field) => {
  const result = v.safeParse(postFormSchema, { ...valid, ...change });

  expect(result.success).toBe(false);
  expect(result.issues?.map((issue) => issue.path?.[0]?.key)).toContain(field);
});

test("絵文字は 1 文字として数える", () => {
  expect(v.safeParse(postFormSchema, { ...valid, title: "😀".repeat(100) }).success).toBe(true);
});

test("タグの区切り方の違いだけなら、同じ記事とみなす", () => {
  expect(isSamePost({ ...valid, tags: "java, spring " }, { ...valid, tags: "java spring" })).toBe(true);
});

test.each([
  ["タイトル", { title: "はじめての記事！" }],
  ["slug", { slug: "second-post" }],
  ["タグ", { tags: "java" }],
  ["タグの大文字と小文字", { tags: "Java spring" }],
  ["本文", { body: "本文。" }],
])("%s が違えば、違う記事とみなす", (_, change) => {
  expect(isSamePost({ ...valid, ...change }, valid)).toBe(false);
});
