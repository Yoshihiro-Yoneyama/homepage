import { expect, test } from "vitest";
import { currentHeadingOf, readingLine } from "./currentHeading";

function positions(...tops: readonly number[]) {
  return tops.map((top, index) => ({ id: `section-${index + 1}`, top }));
}

test("読んでいる位置を過ぎた見出しのうち、いちばん近いものを選ぶ", () => {
  expect(currentHeadingOf(positions(-400, readingLine, readingLine + 1), false)).toBe("section-2");
});

test("どの見出しにも届いていなければ、最初の見出しを選ぶ", () => {
  expect(currentHeadingOf(positions(300, 900), false)).toBe("section-1");
});

test("ページの終わりまで来たら、上まで届かない最後の見出しを選ぶ", () => {
  expect(currentHeadingOf(positions(-400, 500), true)).toBe("section-2");
});

test("見出しがなければ、何も選ばない", () => {
  expect(currentHeadingOf([], false)).toBeUndefined();
});
