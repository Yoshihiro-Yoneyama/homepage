import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { createRoutesStub } from "react-router";
import { afterEach, expect, test } from "vitest";
import { queryClient } from "@/shared/api";
import { apiServer } from "@/shared/testing";
import * as notFound from "./not-found";
import * as post from "./post";
import * as profile from "./profile";
import * as site from "./site";

afterEach(() => queryClient.clear());

function renderSite(url: string) {
  const Stub = createRoutesStub([
    {
      Component: site.default,
      ErrorBoundary: site.ErrorBoundary,
      children: [
        {
          path: "/posts/:slug",
          Component: post.default,
          loader: (args) => post.clientLoader(args as Parameters<typeof post.clientLoader>[0]),
        },
        { path: "/profile", Component: profile.default, loader: profile.clientLoader },
        { path: "*", Component: notFound.default },
      ],
    },
  ]);
  render(
    <QueryClientProvider client={queryClient}>
      <Stub initialEntries={[url]} />
    </QueryClientProvider>,
  );
}

test("記事を slug で読み込んで表示する", async () => {
  apiServer.use(
    http.get("*/api/posts/first-post", () =>
      HttpResponse.json({
        slug: "first-post",
        title: "はじめての記事",
        body: "本文です。",
        tags: [],
        firstPublishedAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
      }),
    ),
  );

  renderSite("/posts/first-post");

  expect(await screen.findByRole("heading", { level: 1, name: "はじめての記事" })).toBeVisible();
});

test("公開されていない記事は、ヘッダーの下にページが見つからないと表示する", async () => {
  apiServer.use(
    http.get("*/api/posts/:slug", () =>
      HttpResponse.json({ title: "Not Found", status: 404, code: "POST_NOT_FOUND" }, { status: 404 }),
    ),
  );

  renderSite("/posts/missing");

  expect(await screen.findByRole("heading", { level: 1, name: "ページが見つかりません" })).toBeVisible();
  expect(screen.getByRole("navigation", { name: "サイト" })).toBeVisible();
});

test("記事を読み込めなければ、2 回やり直したあとで、見つからないとは言わずに知らせる", async () => {
  apiServer.use(
    http.get("*/api/posts/:slug", () =>
      HttpResponse.json({ title: "Internal Server Error", status: 500, code: "INTERNAL_ERROR" }, { status: 500 }),
    ),
  );

  renderSite("/posts/broken");

  expect(await screen.findByRole("alert", {}, { timeout: 3000 })).toHaveTextContent("ページを表示できませんでした");
});

test("自己紹介がまだなければ、エラーにせずにそう表示する", async () => {
  apiServer.use(
    http.get("*/api/profile", () =>
      HttpResponse.json({ title: "Not Found", status: 404, code: "PROFILE_NOT_FOUND" }, { status: 404 }),
    ),
  );

  renderSite("/profile");

  expect(await screen.findByText("自己紹介はまだありません")).toBeVisible();
});

test("どの画面にも当たらない URL はページが見つからないと表示する", async () => {
  renderSite("/no/such/page");

  expect(await screen.findByRole("heading", { level: 1, name: "ページが見つかりません" })).toBeVisible();
});
