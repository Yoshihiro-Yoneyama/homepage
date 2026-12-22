import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { createRoutesStub } from "react-router";
import { afterEach, expect, test } from "vitest";
import { type components, queryClient } from "@/shared/api";
import { apiServer } from "@/shared/testing";
import * as contact from "./contact";
import * as home from "./home";
import * as notFound from "./not-found";
import * as post from "./post";
import * as posts from "./posts";
import * as profile from "./profile";
import * as site from "./site";
import * as work from "./work";

afterEach(() => queryClient.clear());

function renderSite(url: string) {
  const Stub = createRoutesStub([
    {
      Component: site.default,
      ErrorBoundary: site.ErrorBoundary,
      children: [
        { index: true, Component: home.default, handle: home.handle },
        { path: "/posts", Component: posts.default, handle: posts.handle },
        {
          path: "/posts/:slug",
          Component: post.default,
          handle: post.handle,
          loader: (args) => post.clientLoader(args as Parameters<typeof post.clientLoader>[0]),
        },
        { path: "/profile", Component: profile.default, loader: profile.clientLoader, handle: profile.handle },
        { path: "/work", Component: work.default, handle: work.handle },
        { path: "/contact", Component: contact.default, loader: contact.clientLoader, handle: contact.handle },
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

function serveFirstPost() {
  apiServer.use(
    http.get("*/api/posts/first-post", () =>
      HttpResponse.json({
        slug: "first-post",
        title: "はじめての記事",
        body: "本文です。",
        tags: [],
        firstPublishedAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
      } satisfies components["schemas"]["PublishedPostResponse"]),
    ),
  );
}

function crumbs() {
  return within(screen.getByRole("navigation", { name: "現在地" })).getAllByRole("listitem");
}

function currentTabs() {
  return within(screen.getByRole("navigation", { name: "サイト" }))
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page");
}

test("記事を slug で読み込んで表示する", async () => {
  serveFirstPost();

  renderSite("/posts/first-post");

  expect(await screen.findByRole("heading", { level: 1, name: "はじめての記事" })).toBeVisible();
});

test("公開されていない記事は、ヘッダーの下にページが見つからないと表示する", async () => {
  apiServer.use(
    http.get("*/api/posts/:slug", () =>
      HttpResponse.json(
        { title: "Not Found", status: 404, code: "POST_NOT_FOUND" } satisfies components["schemas"]["Problem"],
        { status: 404 },
      ),
    ),
  );

  renderSite("/posts/missing");

  expect(await screen.findByRole("heading", { level: 1, name: "ページが見つかりません" })).toBeVisible();
  expect(screen.getByRole("navigation", { name: "サイト" })).toBeVisible();
});

test("記事を読み込めなければ、2 回やり直したあとで、見つからないとは言わずに知らせる", async () => {
  apiServer.use(
    http.get("*/api/posts/:slug", () =>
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

  renderSite("/posts/broken");

  expect(await screen.findByRole("alert", {}, { timeout: 3000 })).toHaveTextContent("ページを表示できませんでした");
});

test("自己紹介がまだなければ、エラーにせずにそう表示する", async () => {
  apiServer.use(
    http.get("*/api/profile", () =>
      HttpResponse.json(
        { title: "Not Found", status: 404, code: "PROFILE_NOT_FOUND" } satisfies components["schemas"]["Problem"],
        { status: 404 },
      ),
    ),
  );

  renderSite("/profile");

  expect(await screen.findByText("自己紹介はまだありません")).toBeVisible();
});

test("郵便受けには、自己紹介のリンクのうち https のものだけを、別のタブで開く連絡先として並べる", async () => {
  apiServer.use(
    http.get("*/api/profile", () =>
      HttpResponse.json({
        name: "練習 太郎",
        bio: "",
        links: [
          { label: "GitHub", url: "https://github.com/example" },
          { label: "古いサイト", url: "http://example.com" },
          { label: "LinkedIn", url: "https://www.linkedin.com/in/example" },
        ],
        career: [],
        updatedAt: "2026-12-01T00:00:00Z",
      } satisfies components["schemas"]["ProfileResponse"]),
    ),
  );

  renderSite("/contact");

  expect(await screen.findByText("お仕事のご相談は、下の連絡先からどうぞ。")).toBeVisible();
  const links = within(screen.getByRole("list", { name: "連絡先" })).getAllByRole("link");
  expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
    ["GitHub ↗", "https://github.com/example"],
    ["LinkedIn ↗", "https://www.linkedin.com/in/example"],
  ]);
  for (const link of links) {
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
  expect(screen.queryByRole("link", { name: /古いサイト/ })).not.toBeInTheDocument();
  expect(screen.queryByText("連絡先はまだありません")).not.toBeInTheDocument();
});

test("自己紹介がまだなければ、郵便受けは連絡先がまだないと表示する", async () => {
  apiServer.use(
    http.get("*/api/profile", () =>
      HttpResponse.json(
        { title: "Not Found", status: 404, code: "PROFILE_NOT_FOUND" } satisfies components["schemas"]["Problem"],
        { status: 404 },
      ),
    ),
  );

  renderSite("/contact");

  expect(await screen.findByText("連絡先はまだありません")).toBeVisible();
  expect(screen.getByRole("heading", { level: 1, name: "郵便受け — Contact" })).toBeVisible();
  expect(screen.queryByRole("list", { name: "連絡先" })).not.toBeInTheDocument();
});

test("どの画面にも当たらない URL はページが見つからないと表示する", async () => {
  renderSite("/no/such/page");

  expect(await screen.findByRole("heading", { level: 1, name: "ページが見つかりません" })).toBeVisible();
});

test.each([
  ["/posts", "Blog"],
  ["/posts/first-post", "Blog"],
  ["/profile", "Profile"],
  ["/work", "Works"],
  ["/contact", "Contact"],
  ["/", "Home"],
])("%s では、ナビの %s を今いる場所として示す", async (url, tab) => {
  serveFirstPost();
  apiServer.use(
    http.get("*/api/posts", () =>
      HttpResponse.json({ posts: [], nextCursor: null } satisfies components["schemas"]["PublishedPostListResponse"]),
    ),
    http.get("*/api/profile", () =>
      HttpResponse.json(
        { title: "Not Found", status: 404, code: "PROFILE_NOT_FOUND" } satisfies components["schemas"]["Problem"],
        { status: 404 },
      ),
    ),
  );

  renderSite(url);

  expect(await screen.findByRole("link", { name: tab, current: "page" })).toBeVisible();
  expect(currentTabs()).toHaveLength(1);
});

test("記事では、パンくずに 1F PLAN、書庫、記事のタイトルを並べ、上の 2 つから戻れる", async () => {
  serveFirstPost();

  renderSite("/posts/first-post");

  await screen.findByRole("heading", { level: 1, name: "はじめての記事" });
  expect(crumbs().map((item) => item.textContent)).toEqual(["1F PLAN", "書庫 — Blog", "はじめての記事"]);
  const breadcrumb = within(screen.getByRole("navigation", { name: "現在地" }));
  expect(breadcrumb.getByRole("link", { name: "1F PLAN" })).toHaveAttribute("href", "/");
  expect(breadcrumb.getByRole("link", { name: "書庫 — Blog" })).toHaveAttribute("href", "/posts");
  expect(breadcrumb.getAllByRole("link")).toHaveLength(2);
  expect(breadcrumb.getByText("はじめての記事")).toHaveAttribute("aria-current", "page");
});

test("ナビには、Home、Works、Profile、Blog、Contact の順に部屋を並べる", async () => {
  renderSite("/no/such/page");

  await screen.findByRole("heading", { level: 1, name: "ページが見つかりません" });
  const tabs = within(screen.getByRole("navigation", { name: "サイト" })).getAllByRole("link");
  expect(tabs.map((tab) => [tab.textContent, tab.getAttribute("href")])).toEqual([
    ["Home", "/"],
    ["Works", "/work"],
    ["Profile", "/profile"],
    ["Blog", "/posts"],
    ["Contact", "/contact"],
  ]);
});

test.each([
  ["/work", "アトリエ — このサイトの構成", "アトリエ — Works"],
  ["/contact", "郵便受け — Contact", "郵便受け — Contact"],
])("%s では、パンくずに 1F PLAN と部屋の名前を並べる", async (url, heading, room) => {
  apiServer.use(
    http.get("*/api/profile", () =>
      HttpResponse.json(
        { title: "Not Found", status: 404, code: "PROFILE_NOT_FOUND" } satisfies components["schemas"]["Problem"],
        { status: 404 },
      ),
    ),
  );

  renderSite(url);

  expect(await screen.findByRole("heading", { level: 1, name: heading })).toBeVisible();
  expect(crumbs().map((item) => item.textContent)).toEqual(["1F PLAN", room]);
  expect(within(screen.getByRole("navigation", { name: "現在地" })).getByText(room)).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("ホームでは、パンくずは今いる 1F PLAN だけになる", async () => {
  apiServer.use(http.get("*/api/posts", () => HttpResponse.json({ posts: [], nextCursor: null })));
  renderSite("/");

  expect(await screen.findByText("まだ記事はありません")).toBeVisible();
  expect(crumbs().map((item) => item.textContent)).toEqual(["1F PLAN"]);
  expect(within(screen.getByRole("navigation", { name: "現在地" })).queryByRole("link")).not.toBeInTheDocument();
});

test("どの部屋にも当たらない URL では、パンくずは 1F PLAN だけで、ナビのどれも今いる場所にしない", async () => {
  renderSite("/no/such/page");

  await screen.findByRole("heading", { level: 1, name: "ページが見つかりません" });
  expect(crumbs().map((item) => item.textContent)).toEqual(["1F PLAN"]);
  expect(
    within(screen.getByRole("navigation", { name: "現在地" })).getByRole("link", { name: "1F PLAN" }),
  ).toHaveAttribute("href", "/");
  expect(currentTabs()).toHaveLength(0);
});
