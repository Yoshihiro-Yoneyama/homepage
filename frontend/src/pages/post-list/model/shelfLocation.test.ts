import { expect, test } from "vitest";
import { shelfNumberOf, shelfSearchOf } from "./shelfLocation";

test("URL の棚の番号を読む", () => {
  expect(shelfNumberOf("2")).toBe(2);
});

test.each([null, "", "0", "-1", "1.5", "02", "first", "1234567890"])(
  "棚の番号として読めない %o は、番号なしとして扱う",
  (param) => {
    expect(shelfNumberOf(param)).toBeUndefined();
  },
);

test("いちばん新しい棚の URL には番号を付けず、ほかの棚には付ける", () => {
  expect(shelfSearchOf({ tag: undefined, number: 5, count: 5 })).toBe("");
  expect(shelfSearchOf({ tag: undefined, number: 4, count: 5 })).toBe("?shelf=4");
});

test("タグで絞っていれば、棚を移ってもタグを残す", () => {
  expect(shelfSearchOf({ tag: "java", number: 2, count: 2 })).toBe("?tag=java");
  expect(shelfSearchOf({ tag: "java", number: 1, count: 2 })).toBe("?tag=java&shelf=1");
});
