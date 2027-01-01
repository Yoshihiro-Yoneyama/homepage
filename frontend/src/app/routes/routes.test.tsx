import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { createRoutesStub } from "react-router";
import { afterEach, expect, test } from "vitest";
import { rememberLibrary } from "@/entities/post";
import { type components, queryClient } from "@/shared/api";
import { apiServer } from "@/shared/testing";
import * as contact from "./contact";
import * as home from "./home";
import * as legal from "./legal";
import * as notFound from "./not-found";
import * as post from "./post";
import * as posts from "./posts";
import * as privacy from "./privacy";
import * as profile from "./profile";
import * as site from "./site";
import * as work from "./work";

afterEach(() => queryClient.clear());

function renderSite(entry: string | { readonly pathname: string; readonly state: unknown }) {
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
        { path: "/legal", Component: legal.default, loader: legal.clientLoader, handle: legal.handle },
        { path: "/privacy", Component: privacy.default, loader: privacy.clientLoader, handle: privacy.handle },
        { path: "*", Component: notFound.default },
      ],
    },
  ]);
  render(
    <QueryClientProvider client={queryClient}>
      <Stub initialEntries={[entry]} />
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
  expect(linkInMain("記事の一覧")).toHaveAttribute("href", "/posts");
  expect(linkInMain("ホーム")).toHaveAttribute("href", "/");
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

function serveProfile() {
  apiServer.use(
    http.get("*/api/profile", () =>
      HttpResponse.json({
        name: "練習 太郎",
        bio: "",
        links: [{ label: "登壇資料", url: "https://slides.example.com/talk" }],
        career: [],
        updatedAt: "2026-12-01T00:00:00Z",
      } satisfies components["schemas"]["ProfileResponse"]),
    ),
  );
}

function servePublisher() {
  apiServer.use(
    http.get("*/api/publisher", () =>
      HttpResponse.json({
        name: "練習 太郎",
        address: "練習用の住所",
        phone: "+33 1 99 00 00 00",
        email: "contact@example.com",
        siren: "123456782",
        vatNumber: null,
        updatedAt: "2026-12-26T00:00:00Z",
      } satisfies components["schemas"]["PublisherResponse"]),
    ),
  );
}

function servePublisherNotFound() {
  apiServer.use(
    http.get("*/api/publisher", () =>
      HttpResponse.json(
        { title: "Not Found", status: 404, code: "PUBLISHER_NOT_FOUND" } satisfies components["schemas"]["Problem"],
        { status: 404 },
      ),
    ),
  );
}

function servePublisherError() {
  apiServer.use(
    http.get("*/api/publisher", () =>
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
}

function linkInMain(name: string) {
  return within(screen.getByRole("main")).queryByRole("link", { name });
}

test("郵便受けは、運営者情報のメールを連絡先にし、自己紹介のリンクは出さない", async () => {
  serveProfile();
  servePublisher();

  renderSite("/contact");

  expect(await screen.findByText("メールでお送りください。")).toBeVisible();
  expect(screen.getByRole("main")).not.toHaveTextContent("contact@example.com");
  await userEvent.click(within(screen.getByRole("main")).getByRole("button", { name: "メールアドレスを表示" }));
  expect(linkInMain("contact@example.com")).toHaveAttribute("href", "mailto:contact@example.com");
  expect(linkInMain("運営者情報")).toHaveAttribute("href", "/legal");
  expect(linkInMain("登壇資料")).not.toBeInTheDocument();
});

test("玄関は、自己紹介のリンクを出し、運営者情報のメールは出さない", async () => {
  serveProfile();
  servePublisher();

  renderSite("/profile");

  expect(await screen.findByRole("link", { name: "登壇資料" })).toBeVisible();
  expect(linkInMain("登壇資料")).toHaveAttribute("href", "https://slides.example.com/talk");
  expect(linkInMain("contact@example.com")).not.toBeInTheDocument();
  expect(screen.queryByText(/contact@example\.com/)).not.toBeInTheDocument();
});

test("運営者情報がまだなければ、郵便受けは連絡先が準備中だと表示する", async () => {
  servePublisherNotFound();

  renderSite("/contact");

  expect(await screen.findByText("連絡先は準備中です")).toBeVisible();
  expect(screen.getByRole("heading", { level: 1, name: "お仕事のご相談" })).toBeVisible();
  expect(screen.queryByText("メールでお送りください。")).not.toBeInTheDocument();
});

test("運営者情報を読み込めなければ、郵便受けは準備中とは言わずに知らせる", async () => {
  servePublisherError();

  renderSite("/contact");

  expect(await screen.findByRole("alert", {}, { timeout: 3000 })).toHaveTextContent("ページを表示できませんでした");
  expect(screen.queryByText("連絡先は準備中です")).not.toBeInTheDocument();
});

function versionIn(lang: string) {
  const version = screen.getAllByRole("article").find((article) => article.lang === lang);
  if (version === undefined) {
    throw new Error(`No version in ${lang}`);
  }
  return within(version);
}

test("運営者情報は、フランス語の原文と日本語訳を並べ、電話とメールをリンクにする", async () => {
  servePublisher();

  renderSite("/legal");

  expect(await screen.findByRole("heading", { level: 1, name: "運営者情報 Mentions légales" })).toBeVisible();
  expect(versionIn("fr").getByRole("heading", { name: "Éditeur du site" })).toBeVisible();
  expect(versionIn("ja").getByRole("heading", { name: "サイトの運営者" })).toBeVisible();
  for (const [lang, revealLabel] of [
    ["fr", "Afficher l’adresse e-mail"],
    ["ja", "メールアドレスを表示"],
  ] as const) {
    const version = versionIn(lang);
    expect(version.getByText("練習 太郎 EI")).toBeVisible();
    expect(version.getByRole("link", { name: "+33 1 99 00 00 00" })).toHaveAttribute("href", "tel:+33199000000");
    expect(version.queryByText("contact@example.com")).not.toBeInTheDocument();
    await userEvent.click(version.getByRole("button", { name: revealLabel }));
    expect(version.getByRole("link", { name: "contact@example.com" })).toHaveAttribute(
      "href",
      "mailto:contact@example.com",
    );
  }
});

test("運営者情報がまだなければ、エラーにせずに準備中と表示する", async () => {
  servePublisherNotFound();

  renderSite("/legal");

  expect(await screen.findByText("運営者情報は準備中です。")).toBeVisible();
  expect(screen.getByText("Ces informations seront bientôt publiées.")).toBeVisible();
});

test("プライバシーは、運営者情報がまだなくても、扱う情報と権利を表示する", async () => {
  servePublisherNotFound();

  renderSite("/privacy");

  expect(await screen.findByText("連絡先は準備中です。")).toBeVisible();
  expect(versionIn("fr").getByRole("heading", { name: "9. Vos droits" })).toBeVisible();
  expect(versionIn("ja").getByRole("heading", { name: "9. ご本人の権利" })).toBeVisible();
  expect(versionIn("ja").getByRole("link", { name: "運営者情報" })).toHaveAttribute("href", "/legal");
});

test("プライバシーは、運営者情報を読み込めなくても、扱う情報と権利を表示する", async () => {
  servePublisherError();

  renderSite("/privacy");

  expect(await screen.findByText("連絡先は準備中です。", {}, { timeout: 3000 })).toBeVisible();
  expect(versionIn("fr").getByRole("heading", { name: "9. Vos droits" })).toBeVisible();
  expect(versionIn("ja").getByRole("heading", { name: "9. ご本人の権利" })).toBeVisible();
});

test("どのページのフッターからも、運営者情報とプライバシーへ移れる", async () => {
  renderSite("/no/such/page");

  await screen.findByRole("heading", { level: 1, name: "ページが見つかりません" });
  const links = within(screen.getByRole("navigation", { name: "サイトについて" })).getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual(["/legal", "/privacy"]);
});

test("どのページのフッターにも、公開を始めた年と名前で著作権を示す", async () => {
  renderSite("/no/such/page");

  await screen.findByRole("heading", { level: 1, name: "ページが見つかりません" });
  expect(screen.getByRole("contentinfo")).toHaveTextContent("© 2026 Yoshihiro Yoneyama");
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
  servePublisherNotFound();
  apiServer.use(
    http.get("*/api/shelf", () =>
      HttpResponse.json({
        number: 1,
        count: 1,
        books: [],
        tags: [],
      } satisfies components["schemas"]["ShelfResponse"]),
    ),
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

test("記事では、パンくずにホーム、書庫、記事のタイトルを並べ、上の 2 つから戻れる", async () => {
  serveFirstPost();

  renderSite("/posts/first-post");

  await screen.findByRole("heading", { level: 1, name: "はじめての記事" });
  expect(crumbs().map((item) => item.textContent)).toEqual(["ホーム", "書庫", "はじめての記事"]);
  const breadcrumb = within(screen.getByRole("navigation", { name: "現在地" }));
  expect(breadcrumb.getByRole("link", { name: "ホーム" })).toHaveAttribute("href", "/");
  expect(breadcrumb.getByRole("link", { name: "書庫" })).toHaveAttribute("href", "/posts");
  expect(breadcrumb.getAllByRole("link")).toHaveLength(2);
  expect(breadcrumb.getByText("はじめての記事")).toHaveAttribute("aria-current", "page");
});

test("棚から開いた記事では、パンくずの書庫から元の棚とタグに戻れる", async () => {
  serveFirstPost();

  renderSite({ pathname: "/posts/first-post", state: rememberLibrary("?tag=java&shelf=2") });

  await screen.findByRole("heading", { level: 1, name: "はじめての記事" });
  const breadcrumb = within(screen.getByRole("navigation", { name: "現在地" }));
  expect(breadcrumb.getByRole("link", { name: "書庫" })).toHaveAttribute("href", "/posts?tag=java&shelf=2");
});

test("ナビには、Home、Profile、Works、Blog、Contact の順に部屋を並べる", async () => {
  renderSite("/no/such/page");

  await screen.findByRole("heading", { level: 1, name: "ページが見つかりません" });
  const tabs = within(screen.getByRole("navigation", { name: "サイト" })).getAllByRole("link");
  expect(tabs.map((tab) => [tab.textContent, tab.getAttribute("href")])).toEqual([
    ["Home", "/"],
    ["Profile", "/profile"],
    ["Works", "/work"],
    ["Blog", "/posts"],
    ["Contact", "/contact"],
  ]);
});

test.each([
  ["/work", "実績", "アトリエ"],
  ["/contact", "お仕事のご相談", "郵便受け"],
])("%s では、見出しを %s にし、パンくずにホームと部屋の名前を並べる", async (url, heading, room) => {
  servePublisherNotFound();

  renderSite(url);

  expect(await screen.findByRole("heading", { level: 1, name: heading })).toBeVisible();
  expect(crumbs().map((item) => item.textContent)).toEqual(["ホーム", room]);
  expect(within(screen.getByRole("navigation", { name: "現在地" })).getByText(room)).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test.each([
  ["/legal", "運営者情報", "Mentions légales"],
  ["/privacy", "プライバシーポリシー", "Confidentialité"],
])("%s では、パンくずにホームとページの名前を並べ、ナビのどれも今いる場所にしない", async (url, title, french) => {
  servePublisherNotFound();

  renderSite(url);

  expect(await screen.findByRole("heading", { level: 1, name: `${title} ${french}` })).toBeVisible();
  expect(crumbs().map((item) => item.textContent)).toEqual(["ホーム", title]);
  const breadcrumb = within(screen.getByRole("navigation", { name: "現在地" }));
  expect(breadcrumb.getByRole("link", { name: "ホーム" })).toHaveAttribute("href", "/");
  expect(breadcrumb.getByText(title)).toHaveAttribute("aria-current", "page");
  expect(within(screen.getByRole("heading", { level: 1 })).getByText(french)).toHaveAttribute("lang", "fr");
  expect(currentTabs()).toHaveLength(0);
});

test("ホームでは、パンくずは今いるホームだけになる", async () => {
  servePublisherNotFound();
  apiServer.use(
    http.get("*/api/posts", () => HttpResponse.json({ posts: [], nextCursor: null })),
    http.get("*/api/shelf", () => HttpResponse.json({ number: 1, count: 1, books: [], tags: [] })),
  );
  renderSite("/");

  expect(await screen.findByText("まだ記事はありません")).toBeVisible();
  expect(crumbs().map((item) => item.textContent)).toEqual(["ホーム"]);
  expect(within(screen.getByRole("navigation", { name: "現在地" })).queryByRole("link")).not.toBeInTheDocument();
});

test("どの部屋にも当たらない URL では、パンくずはホームだけで、ナビのどれも今いる場所にしない", async () => {
  renderSite("/no/such/page");

  await screen.findByRole("heading", { level: 1, name: "ページが見つかりません" });
  expect(crumbs().map((item) => item.textContent)).toEqual(["ホーム"]);
  expect(
    within(screen.getByRole("navigation", { name: "現在地" })).getByRole("link", { name: "ホーム" }),
  ).toHaveAttribute("href", "/");
  expect(currentTabs()).toHaveLength(0);
});
