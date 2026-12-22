import { expect, test } from "vitest";
import type { PublishedPostSummary } from "@/entities/post";
import { latestPostCount, latestPostsOf } from "./latestPosts";

function summary(slug: string): PublishedPostSummary {
  return { slug, title: slug, tags: [], firstPublishedAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" };
}

function slugs(posts: readonly PublishedPostSummary[]) {
  return posts.map((post) => post.slug);
}

test("まだ読み込んでいなければ、1 件も出さない", () => {
  expect(latestPostsOf(undefined)).toEqual([]);
});

test("API が返した順のまま、先頭から 5 件だけを出す", () => {
  const posts = ["p7", "p6", "p5", "p4", "p3", "p2", "p1"].map(summary);

  expect(latestPostCount).toBe(5);
  expect(slugs(latestPostsOf([{ posts }]))).toEqual(["p7", "p6", "p5", "p4", "p3"]);
});

test("5 件に満たなければ、あるだけを出す", () => {
  expect(slugs(latestPostsOf([{ posts: [summary("only")] }]))).toEqual(["only"]);
});

test("読み足したページがあっても、最初のページから順に 5 件を数える", () => {
  const first = { posts: ["a", "b", "c"].map(summary) };
  const second = { posts: ["d", "e", "f"].map(summary) };

  expect(slugs(latestPostsOf([first, second]))).toEqual(["a", "b", "c", "d", "e"]);
});
