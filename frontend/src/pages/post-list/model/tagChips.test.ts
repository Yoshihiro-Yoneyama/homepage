import { expect, test } from "vitest";
import { tagChipsOf } from "./tagChips";

function labels(chips: ReturnType<typeof tagChipsOf>) {
  return chips.map((chip) => `${chip.label}${chip.current ? "*" : ""}`);
}

test("タグがなく絞り込んでもいなければ、選んだ状態の「すべて」だけを出す", () => {
  expect(labels(tagChipsOf([], undefined))).toEqual(["すべて*"]);
});

test("API が返したタグを、返した順のまま並べる", () => {
  expect(labels(tagChipsOf(["java", "ddd", "infra"], undefined))).toEqual(["すべて*", "#java", "#ddd", "#infra"]);
});

test("絞り込んでいるタグを選んだ状態にし、「すべて」は選ばない", () => {
  expect(labels(tagChipsOf(["java", "ddd"], "ddd"))).toEqual(["すべて", "#java", "#ddd*"]);
});

test("絞り込んだタグの記事が 1 件もなくても、そのタグを選んだ状態で最後に出す", () => {
  expect(labels(tagChipsOf(["java"], "rust"))).toEqual(["すべて", "#java", "#rust*"]);
  expect(tagChipsOf([], "rust").at(-1)).toEqual({ label: "#rust", tag: "rust", current: true });
});

test("絞り込んだタグと書き方が大文字、小文字だけ違っても、API のタグを選んだ状態にし、足さない", () => {
  expect(labels(tagChipsOf(["AI", "java"], "ai"))).toEqual(["すべて", "#AI*", "#java"]);
});
