import { expect, test } from "vitest";
import type { Book } from "@/entities/post";
import { hasFewBooks, tiersOf } from "./tiers";

function books(count: number): readonly Book[] {
  return Array.from({ length: count }, (_, index) => ({
    slug: `book-${index + 1}`,
    title: `本 ${index + 1}`,
    tags: [],
    firstPublishedAt: "2026-12-01T00:00:00Z",
    length: 1000,
  }));
}

test("本を 8 冊ずつ、上の段から順に並べる", () => {
  const tiers = tiersOf(books(24));

  expect(tiers.map((tier) => tier.books.length)).toEqual([8, 8, 8]);
  expect(tiers.map((tier) => tier.books[0]?.slug)).toEqual(["book-1", "book-9", "book-17"]);
});

test("本が足りなくても、空の段を残して 3 段にする", () => {
  expect(tiersOf(books(9)).map((tier) => tier.books.length)).toEqual([8, 1, 0]);
  expect(tiersOf([]).map((tier) => tier.books.length)).toEqual([0, 0, 0]);
});

test("1 段が埋まるまでは、本が少ない棚として扱う", () => {
  expect(hasFewBooks(books(7))).toBe(true);
  expect(hasFewBooks(books(8))).toBe(false);
});
