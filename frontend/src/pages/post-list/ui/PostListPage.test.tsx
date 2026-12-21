import { screen, within } from "@testing-library/react";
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

test("書庫の図面に、公開中の記事を slug、公開日、タグと一緒に並べる", async () => {
  const response: PublishedPostList = { posts: [summary("first-post", "はじめての記事", ["java"])], nextCursor: null };
  apiServer.use(http.get("*/api/posts", () => HttpResponse.json(response)));

  renderPostList();

  const link = await screen.findByRole("link", { name: "はじめての記事" });
  expect(link).toHaveAttribute("href", "/posts/first-post");
  const row = within(screen.getByRole("list", { name: "記事" })).getByRole("listitem");
  expect(row).toHaveTextContent("slug：first-post");
  expect(row).toHaveTextContent("公開日：2026-12-01");
  expect(row).toHaveTextContent("タグ：#java");
  expect(screen.queryByRole("button", { name: "もっと見る" })).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1, name: "書庫 — 記事の一覧" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "1F PLAN に戻る" })).toHaveAttribute("href", "/");
});

test("読み込んだ記事のタグを、最初に出た順に 1 つずつ絞り込みのリンクにする", async () => {
  apiServer.use(
    http.get("*/api/posts", ({ request }) => {
      const cursor = new URL(request.url).searchParams.get("cursor");
      const response: PublishedPostList =
        cursor === "next-page"
          ? { posts: [summary("third", "三つ目の記事", ["infra", "java"])], nextCursor: null }
          : {
              posts: [summary("first", "一つ目の記事", ["java", "ddd"]), summary("second", "二つ目の記事", ["ddd"])],
              nextCursor: "next-page",
            };
      return HttpResponse.json(response);
    }),
  );

  renderPostList();
  await screen.findByRole("link", { name: "一つ目の記事" });

  const filter = screen.getByRole("navigation", { name: "タグで絞り込む" });
  expect(
    within(filter)
      .getAllByRole("link")
      .map((chip) => chip.textContent),
  ).toEqual(["すべて", "#java", "#ddd"]);
  expect(within(filter).getByRole("link", { name: "すべて" })).toHaveAttribute("aria-current", "page");
  expect(within(filter).getByRole("link", { name: "#ddd" })).toHaveAttribute("href", "/posts?tag=ddd");
  expect(within(filter).getByRole("link", { name: "#ddd" })).not.toHaveAttribute("aria-current");

  await userEvent.click(screen.getByRole("button", { name: "もっと見る" }));
  await screen.findByRole("link", { name: "三つ目の記事" });

  expect(
    within(filter)
      .getAllByRole("link")
      .map((chip) => chip.textContent),
  ).toEqual(["すべて", "#java", "#ddd", "#infra"]);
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
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("書庫 — 記事の一覧");
  const filter = screen.getByRole("navigation", { name: "タグで絞り込む" });
  expect(within(filter).getByRole("link", { name: "#java" })).toHaveAttribute("aria-current", "page");
  const all = within(filter).getByRole("link", { name: "すべて" });
  expect(all).toHaveAttribute("href", "/posts");
  expect(all).not.toHaveAttribute("aria-current");
});

test("絞り込んだタグの記事が 1 件もなくても、そのタグを選んだ状態で出す", async () => {
  apiServer.use(
    http.get("*/api/posts", () => HttpResponse.json({ posts: [], nextCursor: null } satisfies PublishedPostList)),
  );

  renderPostList("/posts?tag=rust");

  expect(await screen.findByText("まだ記事はありません")).toBeVisible();
  const filter = screen.getByRole("navigation", { name: "タグで絞り込む" });
  expect(within(filter).getByRole("link", { name: "#rust" })).toHaveAttribute("aria-current", "page");
  expect(within(filter).getByRole("link", { name: "すべて" })).toHaveAttribute("href", "/posts");
});

test("記事がなければそう表示する", async () => {
  apiServer.use(
    http.get("*/api/posts", () => HttpResponse.json({ posts: [], nextCursor: null } satisfies PublishedPostList)),
  );

  renderPostList();

  expect(await screen.findByText("まだ記事はありません")).toBeVisible();
});

test("一時的に読み込めなくても、やり直して表示する", async () => {
  const response: PublishedPostList = { posts: [summary("first-post", "はじめての記事")], nextCursor: null };
  apiServer.use(
    http.get(
      "*/api/posts",
      () =>
        HttpResponse.json(
          {
            title: "Internal Server Error",
            status: 500,
            code: "INTERNAL_ERROR",
          } satisfies components["schemas"]["Problem"],
          { status: 500 },
        ),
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
      HttpResponse.json(
        {
          title: "Internal Server Error",
          status: 500,
          code: "INTERNAL_ERROR",
        } satisfies components["schemas"]["Problem"],
        { status: 500 },
      ),
    ),
  );

  renderPostList();

  expect(await screen.findByRole("alert")).toHaveTextContent("記事を読み込めませんでした");
});
