import { expect, test } from "vitest";
import type { Book } from "@/entities/post";
import { newestShelfFrame, planBooksOf, storageOf } from "./planShelf";

function books(count: number, length: number): readonly Book[] {
  return Array.from({ length: count }, (_, index) => ({
    slug: `book-${index + 1}`,
    title: `本 ${index + 1}`,
    tags: [],
    firstPublishedAt: "2026-12-01T00:00:00Z",
    length,
  }));
}

test("本を棚の左から、重ならないように古い順に並べる", () => {
  const [first, second] = planBooksOf(books(2, 2000));

  expect(first?.box).toEqual({ left: 304, top: 427, width: 8, height: 18 });
  expect(second?.box.left).toBe(313);
});

test("いちばん厚い本が 24 冊並んでも、棚からはみ出さない", () => {
  const last = planBooksOf(books(24, 100_000)).at(-1)?.box;

  expect((last?.left ?? 0) + (last?.width ?? 0)).toBeLessThan(newestShelfFrame.left + newestShelfFrame.width);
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
