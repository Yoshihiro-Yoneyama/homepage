import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { expect, test } from "vitest";
import type { components } from "@/shared/api";
import { apiServer, renderRoutes } from "@/shared/testing";
import { PostListPage } from "./PostListPage";

type PublishedPostList = components["schemas"]["PublishedPostListResponse"];
type PublishedPostSummary = components["schemas"]["PublishedPostSummaryResponse"];

function summary(slug: string, title: string, tags: string[] = []): PublishedPostSummary {
  return { slug, title, tags, firstPublishedAt: "2026-11-30T15:00:00Z", updatedAt: "2026-12-01T00:00:00Z" };
}

function renderPostList(url = "/posts") {
  renderRoutes([{ path: "/posts", Component: PostListPage }], url);
}

test("公開中の記事を、公開日と一緒に一覧にする", async () => {
  const response: PublishedPostList = { posts: [summary("first-post", "はじめての記事", ["java"])], nextCursor: null };
  apiServer.use(http.get("*/api/posts", () => HttpResponse.json(response)));

  renderPostList();

  const link = await screen.findByRole("link", { name: "はじめての記事" });
  expect(link).toHaveAttribute("href", "/posts/first-post");
  expect(screen.getByText("2026-12-01")).toBeVisible();
  expect(screen.getByRole("link", { name: "#java" })).toHaveAttribute("href", "/posts?tag=java");
  expect(screen.queryByRole("button", { name: "もっと見る" })).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1, name: "記事の一覧" })).toBeInTheDocument();
});

test("もっと見るを押すと、続きのカーソルで次の記事を足す", async () => {
  apiServer.use(
    http.get("*/api/posts", ({ request }) => {
      const cursor = new URL(request.url).searchParams.get("cursor");
      const response: PublishedPostList =
        cursor === "next-page"
          ? { posts: [summary("second", "二つ目の記事")], nextCursor: null }
          : { posts: [summary("first", "一つ目の記事")], nextCursor: "next-page" };
      return HttpResponse.json(response);
    }),
  );

  renderPostList();
  await userEvent.click(await screen.findByRole("button", { name: "もっと見る" }));

  expect(await screen.findByRole("link", { name: "二つ目の記事" })).toBeVisible();
  expect(screen.getByRole("link", { name: "一つ目の記事" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "もっと見る" })).not.toBeInTheDocument();
});

test("URL のタグで絞り込んで読み込む", async () => {
  apiServer.use(
    http.get("*/api/posts", ({ request }) => {
      const tag = new URL(request.url).searchParams.get("tag");
      const posts = tag === "java" ? [summary("java-post", "Java の記事", ["java"])] : [];
      return HttpResponse.json({ posts, nextCursor: null } satisfies PublishedPostList);
    }),
  );

  renderPostList("/posts?tag=java");

  expect(await screen.findByRole("link", { name: "Java の記事" })).toBeVisible();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("タグ #java の記事");
  expect(screen.getByRole("link", { name: "すべての記事を見る" })).toHaveAttribute("href", "/posts");
});

test("記事がなければそう表示する", async () => {
  apiServer.use(http.get("*/api/posts", () => HttpResponse.json({ posts: [], nextCursor: null })));

  renderPostList();

  expect(await screen.findByText("まだ記事はありません")).toBeVisible();
});

test("一時的に読み込めなくても、やり直して表示する", async () => {
  const response: PublishedPostList = { posts: [summary("first-post", "はじめての記事")], nextCursor: null };
  apiServer.use(
    http.get(
      "*/api/posts",
      () => HttpResponse.json({ title: "Internal Server Error", status: 500, code: "INTERNAL_ERROR" }, { status: 500 }),
      { once: true },
    ),
    http.get("*/api/posts", () => HttpResponse.json(response)),
  );

  renderPostList();

  expect(await screen.findByRole("link", { name: "はじめての記事" })).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("やり直しても読み込めなければ知らせる", async () => {
  apiServer.use(
    http.get("*/api/posts", () =>
      HttpResponse.json({ title: "Internal Server Error", status: 500, code: "INTERNAL_ERROR" }, { status: 500 }),
    ),
  );

  renderPostList();

  expect(await screen.findByRole("alert")).toHaveTextContent("記事を読み込めませんでした");
});
