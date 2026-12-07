import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, test } from "vitest";
import type { components } from "@/shared/api";
import { apiServer } from "@/shared/testing";
import { HomePage } from "./HomePage";

type PublishedPostList = components["schemas"]["PublishedPostListResponse"];

function renderHomePage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <HomePage />
    </QueryClientProvider>,
  );
}

test("公開中の記事のタイトルを一覧にする", async () => {
  const response: PublishedPostList = {
    posts: [
      {
        slug: "first-post",
        title: "はじめての記事",
        tags: ["java"],
        firstPublishedAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
      },
    ],
    nextCursor: null,
  };
  apiServer.use(http.get("*/api/posts", () => HttpResponse.json(response)));

  renderHomePage();

  expect(await screen.findByText("はじめての記事")).toBeVisible();
});

test("記事がなければそう表示する", async () => {
  const response: PublishedPostList = { posts: [], nextCursor: null };
  apiServer.use(http.get("*/api/posts", () => HttpResponse.json(response)));

  renderHomePage();

  expect(await screen.findByText("まだ記事はありません")).toBeVisible();
});

test("読み込めなければ知らせる", async () => {
  apiServer.use(
    http.get("*/api/posts", () =>
      HttpResponse.json({ title: "Internal Server Error", status: 500, code: "INTERNAL_ERROR" }, { status: 500 }),
    ),
  );

  renderHomePage();

  expect(await screen.findByRole("alert")).toHaveTextContent("記事を読み込めませんでした");
});
