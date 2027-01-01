import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { components } from "@/shared/api";
import { apiServer, renderRoutes } from "@/shared/testing";
import { motionAllowed } from "@/shared/theme";
import { navigateBeforeZoomEndsMs } from "../model/zoom";
import { HomePage } from "./HomePage";
import { introduction } from "./Introduction.css";
import { request } from "./WorkRequest.css";

type PublishedPostList = components["schemas"]["PublishedPostListResponse"];
type PublishedPostSummary = components["schemas"]["PublishedPostSummaryResponse"];

function summary(slug: string, title: string, tags: string[] = []): PublishedPostSummary {
  return { slug, title, tags, firstPublishedAt: "2026-12-10T03:00:00Z", updatedAt: "2026-12-10T03:00:00Z" };
}

function servePosts(response: PublishedPostList) {
  apiServer.use(http.get("*/api/posts", () => HttpResponse.json(response)));
}

type Shelf = components["schemas"]["ShelfResponse"];

function serveShelf(shelf: Shelf) {
  apiServer.use(http.get("*/api/shelf", () => HttpResponse.json(shelf)));
}

type ProblemBody = components["schemas"]["Problem"];

function servePublisher(email: string) {
  apiServer.use(
    http.get("*/api/publisher", () =>
      HttpResponse.json({
        name: "練習 太郎",
        address: null,
        phone: "+33 1 99 00 00 00",
        email,
        siren: "123456782",
        vatNumber: null,
        updatedAt: "2026-12-26T00:00:00Z",
      } satisfies components["schemas"]["PublisherResponse"]),
    ),
  );
}

function servePublisherProblem(problem: ProblemBody) {
  apiServer.use(http.get("*/api/publisher", () => HttpResponse.json(problem, { status: problem.status })));
}

beforeEach(() => {
  servePublisher("contact@example.com");
  servePosts({ posts: [], nextCursor: null });
  serveShelf({ number: 1, count: 1, books: [], tags: [] });
});

test("いちばん上の表題欄に、名称、職種、場所を出し、名称をページの見出しにする", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(screen.getByRole("heading", { level: 1, name: "米山佳宏のホームページ" })).toBeVisible();
  const fields = screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent]);
  expect(fields).toEqual([
    ["名称", "米山佳宏のホームページ"],
    ["職種", "ソフトウェアエンジニア"],
    ["場所", "フランス"],
  ]);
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

function plan() {
  return within(screen.getByRole("region", { name: "平面図" }));
}

const rooms = [
  { plate: "01 玄関", title: "Profile", path: "/profile" },
  { plate: "02 アトリエ", title: "Works", path: "/work" },
  { plate: "03 書庫", title: "Blog", path: "/posts" },
  { plate: "04 郵便受け", title: "Contact", path: "/contact" },
];

test("紹介文、最新の記事、お仕事のご相談の順に並べる", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  const regions = screen.getAllByRole("region").map((region) => region.getAttribute("aria-label") ?? headingOf(region));
  expect(regions).toEqual(["平面図", "はじめに", "最新の記事", "お仕事のご相談"]);
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
});

function headingOf(region: HTMLElement) {
  return within(region).getByRole("heading", { level: 2 }).lastChild?.textContent;
}

test("紹介文と、お仕事のご相談は、狭い画面だけに出す", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(screen.getByRole("region", { name: "はじめに" })).toHaveClass(introduction);
  expect(workRequest()).toHaveClass(request);
});

function workRequest() {
  return screen.getByRole("region", { name: "お仕事のご相談" });
}

test("お仕事のご相談のメールアドレスは、押すまで出さず、押すとメールを書けるリンクで出す", async () => {
  servePublisher("work@example.com");

  renderRoutes([{ path: "/", Component: HomePage }], "/");
  const reveal = await within(workRequest()).findByRole("button", { name: "メールアドレスを表示" });
  expect(workRequest()).not.toHaveTextContent("work@example.com");
  await userEvent.click(reveal);

  expect(within(workRequest()).getByRole("link", { name: "work@example.com" })).toHaveAttribute(
    "href",
    "mailto:work@example.com",
  );
});

test("運営者情報がまだなければ、連絡先は準備中だと表示する", async () => {
  servePublisherProblem({ title: "Not Found", status: 404, code: "PUBLISHER_NOT_FOUND" });

  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(await within(workRequest()).findByText("連絡先は準備中です")).toBeVisible();
});

test("運営者情報を読み込めなければ、ホームはそのままで、相談の欄だけで伝える", async () => {
  servePublisherProblem({ title: "Too Many Requests", status: 429, code: "TOO_MANY_REQUESTS" });

  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(await within(workRequest()).findByRole("alert")).toHaveTextContent("連絡先を読み込めませんでした");
  expect(await latest().findByText("まだ記事はありません")).toBeVisible();
});

test("平面図には、4 つの部屋だけを描き、どれもリンクにする", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(plan().getAllByRole("link")).toHaveLength(rooms.length);
  expect(plan().queryByText(/書斎/)).not.toBeInTheDocument();
  expect(plan().queryByText(/機械室/)).not.toBeInTheDocument();
});

test.each(rooms)("平面図の $plate は、$title と添えて $path へのリンクになる", ({ plate, title, path }) => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  const room = plan().getByRole("link", { name: new RegExp(plate) });
  expect(room).toHaveAttribute("href", path);
  expect(room).toHaveTextContent(title);
});

test("どの部屋にも矢印のリンクを出し、説明の文は書庫だけに添える", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(
    plan()
      .getAllByRole("link")
      .map((room) => room.textContent),
  ).toEqual([
    "01 玄関Profile→ 経歴と技術スタック",
    "02 アトリエWorks→ 実績を見る",
    "03 書庫Blog日々思っていること→ 記事の一覧",
    "04 郵便受けContact→ お仕事のご相談",
  ]);
});

function book(slug: string): Shelf["books"][number] {
  return { slug, title: slug, tags: ["java"], firstPublishedAt: "2026-12-10T03:00:00Z", length: 1000 };
}

function drawnBooks(region: HTMLElement) {
  return Array.from(region.querySelectorAll("[data-book]"), (drawn) => drawn.getAttribute("data-book"));
}

test("いちばん新しい棚の本を、平面図の書庫に、古い順に並べる", async () => {
  serveShelf({ number: 3, count: 3, books: [book("older"), book("newer")], tags: ["java"] });

  renderRoutes([{ path: "/", Component: HomePage }], "/");

  const drawing = screen.getByRole("region", { name: "平面図" });
  await waitFor(() => expect(drawnBooks(drawing)).toEqual(["older", "newer"]));
  expect(drawing.querySelectorAll("[data-full-shelf]")).toHaveLength(2);
  expect(plan().getAllByRole("link")).toHaveLength(rooms.length);
});

test("棚を読み込めなくても、空の棚で平面図を出す", async () => {
  apiServer.use(
    http.get("*/api/shelf", () =>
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

  expect(await latest().findByText("まだ記事はありません")).toBeVisible();
  expect(plan().getByRole("link", { name: /書庫/ })).toBeVisible();
  expect(drawnBooks(screen.getByRole("region", { name: "平面図" }))).toEqual([]);
});

test("部屋を押すとページに移ることを、平面図の中で伝える", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(plan().getByText("部屋をクリックすると、それぞれのページに移ります。")).toBeVisible();
});

test("平面図を切り替えるボタンは出さない", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(screen.queryByRole("button")).not.toBeInTheDocument();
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

  await userEvent.click(plan().getByRole("link", { name: /玄関/ }));

  expect(screen.getByRole("heading", { name: "Profile のページ" })).toBeVisible();
});

test("動きを許す設定では、平面図の部屋を押すと図面がその部屋へ寄ってから、部屋のページへ移る", async () => {
  stubMotionPreference(true);
  vi.useFakeTimers();
  renderHomeWithRooms();

  fireEvent.click(plan().getByRole("link", { name: /書庫/ }));

  expect(screen.getByRole("region", { name: "平面図" })).toHaveAttribute("aria-busy", "true");
  expect(screen.queryByRole("heading", { name: "Blog のページ" })).not.toBeInTheDocument();

  fireEvent.click(plan().getByRole("link", { name: /玄関/ }));
  await act(() => vi.advanceTimersByTimeAsync(navigateBeforeZoomEndsMs));

  expect(screen.getByRole("heading", { name: "Blog のページ" })).toBeVisible();
});

test.each([{ ctrlKey: true }, { metaKey: true }])(
  "修飾キー %o 付きで押した部屋は、図面を寄せずにふつうのリンクとして扱う",
  async (modifier) => {
    stubMotionPreference(true);
    vi.useFakeTimers();
    renderHomeWithRooms();

    fireEvent.click(plan().getByRole("link", { name: /玄関/ }), modifier);
    await act(() => vi.advanceTimersByTimeAsync(navigateBeforeZoomEndsMs));

    expect(screen.getByRole("region", { name: "平面図" })).not.toHaveAttribute("aria-busy");
    expect(screen.queryByRole("heading", { name: "Profile のページ" })).not.toBeInTheDocument();
  },
);
