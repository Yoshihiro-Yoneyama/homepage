import { expect, test } from "vitest";
import type { Book } from "@/entities/post";
import { newestShelfFrame, planBooksOf, smallShelfBookWidth, storageOf } from "./planShelf";

function books(count: number, length: number): readonly Book[] {
  return Array.from({ length: count }, (_, index) => ({
    slug: `book-${index + 1}`,
    title: `本 ${index + 1}`,
    tags: [],
    firstPublishedAt: "2026-12-01T00:00:00Z",
    length,
  }));
}

function rightOf(box: { readonly left: number; readonly width: number }): number {
  return box.left + box.width;
}

test("本を棚の左から、重ならないように古い順に並べる", () => {
  const placed = planBooksOf([...books(3, 2000), ...books(3, 100_000)]).map((book) => book.box);

  placed.slice(1).forEach((box, index) => {
    expect(box.left).toBeGreaterThan(rightOf(placed[index] ?? box));
  });
  placed.forEach((box) => {
    expect(box.left).toBeGreaterThanOrEqual(newestShelfFrame.left);
    expect(box.top).toBeGreaterThanOrEqual(newestShelfFrame.top);
    expect(box.top + box.height).toBeLessThanOrEqual(newestShelfFrame.top + newestShelfFrame.height);
  });
});

test("いちばん厚い本が 24 冊並んでも、棚からはみ出さない", () => {
  const last = planBooksOf(books(24, 100_000)).at(-1)?.box;

  expect(rightOf(last ?? newestShelfFrame)).toBeLessThan(rightOf(newestShelfFrame));
});

test("小さな棚は、いちばん厚い本が 24 冊並んでも、幅 375px の一覧（295px）に収まる", () => {
  const gap = 1;
  const width = books(24, 100_000).reduce((sum, book) => sum + smallShelfBookWidth(book.length), 0) + 23 * gap;

  expect(width).toBeLessThanOrEqual(295);
});

function filledCells(shelfCount: number) {
  return storageOf(shelfCount).map((shelf) => shelf.cells.length);
}

test("棚が 1 つ埋まって次の棚が立つたびに、壁の棚を 1 マス塗る", () => {
  expect(filledCells(1)).toEqual([0]);
  expect(filledCells(2)).toEqual([1]);
  expect(filledCells(5)).toEqual([4]);
});

test("右の壁の 4 マスが埋まったら、窓の横に棚を足し、12 マスで止まる", () => {
  expect(filledCells(6)).toEqual([4, 1]);
  expect(filledCells(10)).toEqual([4, 4, 1]);
  expect(filledCells(13)).toEqual([4, 4, 4]);
  expect(filledCells(40)).toEqual([4, 4, 4]);
});
