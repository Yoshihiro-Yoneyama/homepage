import { act, fireEvent, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { components } from "@/shared/api";
import { apiServer, renderRoutes } from "@/shared/testing";
import { motionAllowed } from "@/shared/theme";
import { navigateBeforeZoomEndsMs } from "../model/zoom";
import { HomePage } from "./HomePage";

type PublishedPostList = components["schemas"]["PublishedPostListResponse"];
type PublishedPostSummary = components["schemas"]["PublishedPostSummaryResponse"];

function summary(slug: string, title: string, tags: string[] = []): PublishedPostSummary {
  return { slug, title, tags, firstPublishedAt: "2026-12-10T03:00:00Z", updatedAt: "2026-12-10T03:00:00Z" };
}

function servePosts(response: PublishedPostList) {
  apiServer.use(http.get("*/api/posts", () => HttpResponse.json(response)));
}

beforeEach(() => servePosts({ posts: [], nextCursor: null }));

test("図面の帯に、肩書きと図面の番号を出す", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(screen.getByText("Software Engineer · Rennes, FR")).toBeVisible();
  expect(screen.getByText("SHEET A-100 — 1F PLAN / S=1:100")).toBeVisible();
  expect(screen.queryByRole("link", { name: "最新の記事を読む" })).not.toBeInTheDocument();
});

function latest() {
  return within(screen.getByRole("region", { name: "最新の記事" }));
}

test("平面図の下に、API が返した順で最新の記事を 5 件まで並べ、それぞれの記事へ移れる", async () => {
  servePosts({
    posts: [6, 5, 4, 3, 2, 1].map((n) => summary(`post-${n}`, `記事 ${n}`, n === 6 ? ["java", "ddd"] : [])),
    nextCursor: "next-page",
  });

  renderRoutes([{ path: "/", Component: HomePage }], "/");

  const rows = await latest().findAllByRole("listitem");
  expect(rows.map((row) => within(row).getByRole("link").textContent)).toEqual([
    "記事 6",
    "記事 5",
    "記事 4",
    "記事 3",
    "記事 2",
  ]);
  expect(latest().getByRole("link", { name: "記事 6" })).toHaveAttribute("href", "/posts/post-6");
  expect(rows[0]).toHaveTextContent("公開日：2026-12-10");
  expect(rows[0]).toHaveTextContent("タグ：#java #ddd");
  expect(latest().queryByRole("button", { name: "もっと見る" })).not.toBeInTheDocument();
});

test("最新の記事の見出しの横から、記事の一覧へ移れる", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(latest().getByRole("heading", { level: 2, name: "最新の記事" })).toBeVisible();
  expect(latest().getByRole("link", { name: "記事の一覧" })).toHaveAttribute("href", "/posts");
});

test("公開中の記事がなければ、そう表示する", async () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(await latest().findByText("まだ記事はありません")).toBeVisible();
});

test("記事を読み込めなければ、平面図はそのままで、記事の欄だけで伝える", async () => {
  apiServer.use(
    http.get("*/api/posts", () =>
      HttpResponse.json(
        {
          title: "Too Many Requests",
          status: 429,
          code: "TOO_MANY_REQUESTS",
        } satisfies components["schemas"]["Problem"],
        { status: 429 },
      ),
    ),
  );

  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(await latest().findByRole("alert")).toHaveTextContent("記事を読み込めませんでした");
  expect(plan().getByRole("link", { name: /書庫/ })).toBeVisible();
});

const linkedRooms = [
  ["02 アトリエ", "Works", "/work"],
  ["03 書斎", "Profile", "/profile"],
  ["04 書庫", "Blog", "/posts"],
  ["06 郵便受け", "Contact", "/contact"],
];

test("ページのある部屋をすべて一覧にし、それぞれの部屋へ移れる", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  const rooms = within(screen.getByRole("navigation", { name: "部屋の一覧" })).getAllByRole("link");
  expect(rooms.map((room) => [room.textContent, room.getAttribute("href")])).toEqual(
    linkedRooms.map(([plate, title, path]) => [`${plate} ${title}`, path]),
  );
});

function plan() {
  return within(screen.getByRole("region", { name: "平面図" }));
}

test.each([
  ["アトリエ", "→ このサイトの構成", "/work"],
  ["書斎", "→ 経歴と技術スタック", "/profile"],
  ["書庫", "→ 記事の一覧", "/posts"],
  ["郵便受け", "→ お仕事のご相談", "/contact"],
])("平面図の %s は、%s と添えて %s へのリンクになる", (title, hint, path) => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  const room = plan().getByRole("link", { name: new RegExp(title) });
  expect(room).toHaveAttribute("href", path);
  expect(room).toHaveTextContent(hint);
});

test.each([
  ["01 玄関", "About"],
  ["05 機械室", "Server"],
])("平面図の %s は、%s と描くだけでリンクにしない", (plate, title) => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(plan().getByText(plate)).toBeVisible();
  expect(plan().getByText(title)).toBeVisible();
  expect(plan().queryByRole("link", { name: new RegExp(plate) })).not.toBeInTheDocument();
  expect(plan().getAllByRole("link")).toHaveLength(linkedRooms.length);
});

test("玄関には、ヘッダーと重なる名前や帯と重なる肩書きを出さず、一言の紹介を出す", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(plan().getByText(/建築の設計から/)).toHaveTextContent("建築の設計からソフトウェアの設計へ");
  expect(plan().queryByText("Yoshihiro Yoneyama")).not.toBeInTheDocument();
  expect(plan().queryByText(/Rennes/)).not.toBeInTheDocument();
});

test("機械室は、入口から奥へ流れる順に設備を並べる", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(plan().getByText(/cloudflared → traefik/)).toHaveTextContent(
    "cloudflared → traefiknginx · backend ×2postgres · Grafana",
  );
});

test("平面図と部屋の一覧を切り替えるボタンは出さない", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(screen.getByText(/^凡例:/)).toBeVisible();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function ProfileStub() {
  return <h1>Profile のページ</h1>;
}

function BlogStub() {
  return <h1>Blog のページ</h1>;
}

function renderHomeWithRooms() {
  renderRoutes(
    [
      { path: "/", Component: HomePage },
      { path: "/profile", Component: ProfileStub },
      { path: "/posts", Component: BlogStub },
    ],
    "/",
  );
}

function stubMotionPreference(allowed: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === motionAllowed ? allowed : !allowed,
  }));
}

test.each([
  ["動きを減らす設定", () => stubMotionPreference(false)],
  ["matchMedia のない環境", () => vi.stubGlobal("matchMedia", undefined)],
])("%s では、平面図の部屋を押すとすぐにその部屋のページへ移る", async (_, setUp) => {
  setUp();
  renderHomeWithRooms();

  await userEvent.click(plan().getByRole("link", { name: /書斎/ }));

  expect(screen.getByRole("heading", { name: "Profile のページ" })).toBeVisible();
});

test("動きを許す設定では、平面図の部屋を押すと図面がその部屋へ寄ってから、部屋のページへ移る", async () => {
  stubMotionPreference(true);
  vi.useFakeTimers();
  renderHomeWithRooms();

  fireEvent.click(plan().getByRole("link", { name: /書庫/ }));

  expect(screen.getByRole("region", { name: "平面図" })).toHaveAttribute("aria-busy", "true");
  expect(screen.queryByRole("heading", { name: "Blog のページ" })).not.toBeInTheDocument();

  fireEvent.click(plan().getByRole("link", { name: /書斎/ }));
  await act(() => vi.advanceTimersByTimeAsync(navigateBeforeZoomEndsMs));

  expect(screen.getByRole("heading", { name: "Blog のページ" })).toBeVisible();
});

test.each([{ ctrlKey: true }, { metaKey: true }])(
  "修飾キー %o 付きで押した部屋は、図面を寄せずにふつうのリンクとして扱う",
  async (modifier) => {
    stubMotionPreference(true);
    vi.useFakeTimers();
    renderHomeWithRooms();

    fireEvent.click(plan().getByRole("link", { name: /書斎/ }), modifier);
    await act(() => vi.advanceTimersByTimeAsync(navigateBeforeZoomEndsMs));

    expect(screen.getByRole("region", { name: "平面図" })).not.toHaveAttribute("aria-busy");
    expect(screen.queryByRole("heading", { name: "Profile のページ" })).not.toBeInTheDocument();
  },
);
