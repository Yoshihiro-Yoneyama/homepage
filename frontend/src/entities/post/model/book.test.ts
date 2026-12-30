import { expect, test } from "vitest";
import { bookInkOf, bookSizeOf, bookThicknessOf } from "./book";

test("本の色は 1 つ目のタグだけで決まり、同じタグならいつも同じ色になる", () => {
  expect(bookInkOf(["java", "ddd"])).toBe(bookInkOf(["java"]));
  expect(bookInkOf(["java"])).not.toBe("paper");
});

test("タグの大文字と小文字を書き換えても、本の色は変わらない", () => {
  expect(bookInkOf(["AI"])).toBe(bookInkOf(["ai"]));
  expect(bookInkOf(["Java", "ddd"])).toBe(bookInkOf(["java"]));
});

test("タグのない本は、紙の色にする", () => {
  expect(bookInkOf([])).toBe("paper");
});

test("本の高さは slug だけで決まり、3 種類が混ざる", () => {
  const sizes = Array.from({ length: 24 }, (_, index) => bookSizeOf(`post-${index + 1}`));

  expect(bookSizeOf("post-1")).toBe(sizes[0]);
  expect(new Set(sizes)).toEqual(new Set(["short", "medium", "tall"]));
});

test("本の厚みは、文字数が多いほど 1 に近づき、8,000 文字で止まる", () => {
  expect(bookThicknessOf(0)).toBe(0);
  expect(bookThicknessOf(2000)).toBe(0.5);
  expect(bookThicknessOf(8000)).toBe(1);
  expect(bookThicknessOf(100_000)).toBe(1);
});
