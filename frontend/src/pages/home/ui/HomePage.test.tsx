import { act, fireEvent, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { renderRoutes } from "@/shared/testing";
import { HomePage } from "./HomePage";

test("最新の記事を読むから記事の一覧へ移れる", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(screen.getByRole("link", { name: "最新の記事を読む" })).toHaveAttribute("href", "/posts");
});

test("今ある部屋を一覧にし、それぞれの部屋へ移れる", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  const rooms = within(screen.getByRole("navigation", { name: "部屋の一覧" }));
  expect(rooms.getByRole("link", { name: "03 STUDY 書斎 — Profile" })).toHaveAttribute("href", "/profile");
  expect(rooms.getByRole("link", { name: "04 LIBRARY 書庫 — Blog" })).toHaveAttribute("href", "/posts");
  expect(rooms.getAllByRole("link")).toHaveLength(2);
});

function plan() {
  return within(screen.getByRole("region", { name: "平面図" }));
}

test("平面図の書斎と書庫は、それぞれの部屋へのリンクになる", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(plan().getByRole("link", { name: /書斎 — Profile/ })).toHaveAttribute("href", "/profile");
  expect(plan().getByRole("link", { name: /書庫 — Blog/ })).toHaveAttribute("href", "/posts");
  expect(plan().getAllByRole("link")).toHaveLength(2);
});

test.each(["玄関 — About", "工房 — Work", "機械室 — Server", "郵便受け — Contact"])(
  "平面図の %s は、描くだけでリンクにしない",
  (title) => {
    renderRoutes([{ path: "/", Component: HomePage }], "/");

    expect(plan().getByText(title)).toBeVisible();
    expect(plan().queryByRole("link", { name: new RegExp(title) })).not.toBeInTheDocument();
  },
);

test("一覧で見るを押すと、平面図の代わりに部屋の一覧を出し、平面図で見るで平面図に戻る", async () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(screen.getByRole("button", { name: "一覧で見る" })).toBeVisible();
  expect(screen.getByText(/^凡例:/)).toBeVisible();

  await userEvent.click(screen.getByRole("button", { name: "一覧で見る" }));

  expect(screen.getByRole("button", { name: "平面図で見る" })).toBeVisible();
  expect(screen.queryByRole("region", { name: "平面図" })).not.toBeInTheDocument();
  expect(screen.queryByText(/^凡例:/)).not.toBeInTheDocument();
  const rooms = within(screen.getByRole("navigation", { name: "部屋の一覧" }));
  expect(rooms.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/profile", "/posts"]);

  await userEvent.click(screen.getByRole("button", { name: "平面図で見る" }));

  expect(screen.getByRole("button", { name: "一覧で見る" })).toBeVisible();
  expect(plan().getAllByRole("link")).toHaveLength(2);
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
    matches: query === "(prefers-reduced-motion: no-preference)" ? allowed : !allowed,
  }));
}

test.each([
  ["動きを減らす設定", () => stubMotionPreference(false)],
  ["matchMedia のない環境", () => vi.stubGlobal("matchMedia", undefined)],
])("%s では、平面図の部屋を押すとすぐにその部屋のページへ移る", async (_, setUp) => {
  setUp();
  renderHomeWithRooms();

  await userEvent.click(plan().getByRole("link", { name: /書斎 — Profile/ }));

  expect(screen.getByRole("heading", { name: "Profile のページ" })).toBeVisible();
});

test("動きを許す設定では、平面図の部屋を押すと図面がその部屋へ寄ってから、部屋のページへ移る", async () => {
  stubMotionPreference(true);
  vi.useFakeTimers();
  renderHomeWithRooms();

  fireEvent.click(plan().getByRole("link", { name: /書庫 — Blog/ }));

  expect(screen.getByRole("region", { name: "平面図" })).toHaveAttribute("aria-busy", "true");
  expect(screen.queryByRole("heading", { name: "Blog のページ" })).not.toBeInTheDocument();

  fireEvent.click(plan().getByRole("link", { name: /書斎 — Profile/ }));
  await act(() => vi.advanceTimersByTimeAsync(420));

  expect(screen.getByRole("heading", { name: "Blog のページ" })).toBeVisible();
});

test.each([{ ctrlKey: true }, { metaKey: true }])(
  "修飾キー %o 付きで押した部屋は、図面を寄せずにふつうのリンクとして扱う",
  async (modifier) => {
    stubMotionPreference(true);
    vi.useFakeTimers();
    renderHomeWithRooms();

    fireEvent.click(plan().getByRole("link", { name: /書斎 — Profile/ }), modifier);
    await act(() => vi.advanceTimersByTimeAsync(420));

    expect(screen.getByRole("region", { name: "平面図" })).not.toHaveAttribute("aria-busy");
    expect(screen.queryByRole("heading", { name: "Profile のページ" })).not.toBeInTheDocument();
  },
);
