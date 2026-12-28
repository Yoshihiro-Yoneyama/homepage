import { useQueryClient } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { useLocation } from "react-router";
import { afterEach, expect, test, vi } from "vitest";
import { hasUnsavedPosts, keepUnsavedPost, newUnsavedPostKey } from "@/entities/admin-post";
import { apiClient } from "@/shared/api";
import { apiServer, renderRoutes } from "@/shared/testing";
import * as layout from "./layout";
import * as posts from "./posts";

afterEach(() => vi.restoreAllMocks());

function CurrentPath() {
  const location = useLocation();
  const cachedQueries = useQueryClient().getQueryCache().getAll().length;
  return (
    <>
      <p>今の場所 {`${location.pathname}${location.search}`}</p>
      <p>残っているデータ {cachedQueries} 件</p>
    </>
  );
}

function renderAdmin(url: string) {
  renderRoutes(
    [
      {
        path: "/admin",
        Component: layout.default,
        loader: (args) => layout.clientLoader(args as Parameters<typeof layout.clientLoader>[0]),
        children: [{ index: true, Component: posts.default }],
      },
      { path: "/admin/login", Component: CurrentPath },
    ],
    url,
  );
}

const session = http.get("*/api/admin/session", () =>
  HttpResponse.json({ headerName: "X-CSRF-TOKEN", token: "token-1" }),
);
const emptyPosts = http.get("*/api/admin/posts", () =>
  HttpResponse.json({ posts: [], nextCursor: null, readModel: { status: "CAUGHT_UP" } }),
);

test("ログインしていなければ、戻り先を付けてログイン画面へ移る", async () => {
  apiServer.use(
    http.get("*/api/admin/session", () =>
      HttpResponse.json({ title: "Unauthorized", status: 401, code: "AUTHENTICATION_REQUIRED" }, { status: 401 }),
    ),
  );

  renderAdmin("/admin");

  expect(await screen.findByText("今の場所 /admin/login?next=%2Fadmin")).toBeVisible();
});

test("ログインしていれば、記事の一覧を表示する", async () => {
  apiServer.use(session, emptyPosts);

  renderAdmin("/admin");

  expect(await screen.findByRole("heading", { level: 1, name: "記事" })).toBeVisible();
  expect(await screen.findByText(/まだ記事はありません/)).toBeVisible();
});

test("ログアウトは CSRF トークンを付けて送り、ログイン画面へ移る", async () => {
  let csrfHeader: string | null = null;
  apiServer.use(
    session,
    emptyPosts,
    http.post("*/api/logout", ({ request }) => {
      csrfHeader = request.headers.get("X-CSRF-TOKEN");
      return new HttpResponse(null, { status: 204 });
    }),
  );

  renderAdmin("/admin");
  await userEvent.click(await screen.findByRole("button", { name: "ログアウト" }));

  expect(await screen.findByText("今の場所 /admin/login")).toBeVisible();
  expect(csrfHeader).toBe("token-1");
});

test("ログアウトしたら、CSRF トークンを忘れ、読み込んだデータを消す", async () => {
  const csrfHeaders: (string | null)[] = [];
  apiServer.use(
    session,
    emptyPosts,
    http.post("*/api/logout", ({ request }) => {
      csrfHeaders.push(request.headers.get("X-CSRF-TOKEN"));
      return new HttpResponse(null, { status: 204 });
    }),
  );

  renderAdmin("/admin");
  await screen.findByText(/まだ記事はありません/);
  await userEvent.click(screen.getByRole("button", { name: "ログアウト" }));

  expect(await screen.findByText("今の場所 /admin/login")).toBeVisible();
  expect(screen.getByText("残っているデータ 0 件")).toBeVisible();
  await apiClient.POST("/api/logout");
  expect(csrfHeaders).toEqual(["token-1", null]);
});

test("書きかけが残っていれば、ログアウトの前に確かめ、ログアウトしたら消す", async () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  let logouts = 0;
  apiServer.use(
    session,
    emptyPosts,
    http.post("*/api/logout", () => {
      logouts += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const empty = { title: "", slug: "", tags: "", body: "" };
  keepUnsavedPost(newUnsavedPostKey(), { postId: null, values: { ...empty, title: "書きかけ" }, basedOn: empty });

  renderAdmin("/admin");
  await userEvent.click(await screen.findByRole("button", { name: "ログアウト" }));
  expect(confirm).toHaveBeenCalledWith(expect.stringContaining("ログアウトすると消えます"));
  expect(logouts).toBe(0);
  expect(hasUnsavedPosts()).toBe(true);

  confirm.mockReturnValue(true);
  await userEvent.click(screen.getByRole("button", { name: "ログアウト" }));
  expect(await screen.findByText("今の場所 /admin/login")).toBeVisible();
  expect(hasUnsavedPosts()).toBe(false);
});
