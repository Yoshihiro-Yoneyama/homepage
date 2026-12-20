import { expect, test } from "vitest";
import { postTitleOf } from "./postTitle";

test("読み込んだ記事からタイトルを取り出す", () => {
  expect(postTitleOf({ slug: "first", title: "はじめての記事" })).toBe("はじめての記事");
});

test.each([
  ["記事が見つからず読み込みが失敗したとき", undefined],
  ["null", null],
  ["タイトルのない値", { slug: "first" }],
  ["タイトルが文字列でない値", { title: 42 }],
])("%s は、タイトルなしとして扱う", (_, loaderData) => {
  expect(postTitleOf(loaderData)).toBeUndefined();
});
