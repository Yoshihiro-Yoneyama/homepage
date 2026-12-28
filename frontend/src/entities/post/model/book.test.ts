import { expect, test } from "vitest";
import { bookInkOf, bookThicknessOf } from "./book";

test("本の色は 1 つ目のタグだけで決まり、同じタグならいつも同じ色になる", () => {
  expect(bookInkOf(["java", "ddd"])).toBe(bookInkOf(["java"]));
  expect(bookInkOf(["java"])).not.toBe("paper");
});

test("タグのない本は、紙の色にする", () => {
  expect(bookInkOf([])).toBe("paper");
});

test("本の厚みは、文字数が多いほど 1 に近づき、8,000 文字で止まる", () => {
  expect(bookThicknessOf(0)).toBe(0);
  expect(bookThicknessOf(2000)).toBe(0.5);
  expect(bookThicknessOf(8000)).toBe(1);
  expect(bookThicknessOf(100_000)).toBe(1);
});
