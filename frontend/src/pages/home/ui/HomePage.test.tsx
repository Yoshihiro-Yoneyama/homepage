import { act, fireEvent, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { renderRoutes } from "@/shared/testing";
import { motionAllowed } from "@/shared/theme";
import { navigateBeforeZoomEndsMs } from "../model/zoom";
import { HomePage } from "./HomePage";

test("最新の記事を読むから記事の一覧へ移れる", () => {
  renderRoutes([{ path: "/", Component: HomePage }], "/");

  expect(screen.getByRole("link", { name: "最新の記事を読む" })).toHaveAttribute("href", "/posts");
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
