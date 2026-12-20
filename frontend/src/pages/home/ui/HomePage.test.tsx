import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test } from "vitest";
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

  expect(screen.getByRole("button", { name: "一覧で見る" })).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByText(/^凡例:/)).toBeVisible();

  await userEvent.click(screen.getByRole("button", { name: "一覧で見る" }));

  expect(screen.getByRole("button", { name: "平面図で見る" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.queryByRole("region", { name: "平面図" })).not.toBeInTheDocument();
  expect(screen.queryByText(/^凡例:/)).not.toBeInTheDocument();
  const rooms = within(screen.getByRole("navigation", { name: "部屋の一覧" }));
  expect(rooms.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/profile", "/posts"]);

  await userEvent.click(screen.getByRole("button", { name: "平面図で見る" }));

  expect(screen.getByRole("button", { name: "一覧で見る" })).toHaveAttribute("aria-pressed", "false");
  expect(plan().getAllByRole("link")).toHaveLength(2);
});
