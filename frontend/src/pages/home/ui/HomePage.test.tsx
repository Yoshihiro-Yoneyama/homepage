import { screen, within } from "@testing-library/react";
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
