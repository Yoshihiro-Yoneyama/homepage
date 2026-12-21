import { expect, test } from "vitest";
import { tagChipsOf } from "./tagChips";

function labels(chips: ReturnType<typeof tagChipsOf>) {
  return chips.map((chip) => `${chip.label}${chip.current ? "*" : ""}`);
}

test("記事がなく絞り込んでもいなければ、選んだ状態の「すべて」だけを出す", () => {
  expect(labels(tagChipsOf([], undefined))).toEqual(["すべて*"]);
});

test("読み込んだ記事のタグを、最初に出た順に 1 つずつ並べる", () => {
  const posts = [{ tags: ["java", "ddd"] }, { tags: ["ddd", "infra"] }, { tags: [] }];

  expect(labels(tagChipsOf(posts, undefined))).toEqual(["すべて*", "#java", "#ddd", "#infra"]);
});

test("絞り込んでいるタグを選んだ状態にし、「すべて」は選ばない", () => {
  expect(labels(tagChipsOf([{ tags: ["java", "ddd"] }], "ddd"))).toEqual(["すべて", "#java", "#ddd*"]);
});

test("絞り込んだタグの記事が 1 件もなくても、そのタグを選んだ状態で最後に出す", () => {
  expect(labels(tagChipsOf([{ tags: ["java"] }], "rust"))).toEqual(["すべて", "#java", "#rust*"]);
  expect(tagChipsOf([], "rust").at(-1)).toEqual({ label: "#rust", tag: "rust", current: true });
});
