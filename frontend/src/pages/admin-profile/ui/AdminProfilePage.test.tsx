import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { Link } from "react-router";
import { expect, test } from "vitest";
import type { AdminProfile } from "@/entities/profile";
import { apiServer, renderRoutes } from "@/shared/testing";
import { AdminProfilePage } from "./AdminProfilePage";

const saved: AdminProfile = {
  version: 2,
  profile: {
    name: "練習 太郎",
    bio: "練習用です。",
    links: [{ label: "GitHub", url: "https://github.com/example" }],
    career: [{ start: "2020-04", end: null, organization: "練習株式会社", role: "エンジニア", description: "" }],
    updatedAt: "2026-12-01T00:00:00Z",
  },
};

function AdminProfilePageWithLinkAway() {
  return (
    <>
      <Link to="/admin">ほかの画面へ</Link>
      <AdminProfilePage />
    </>
  );
}

function LinkBack() {
  return <Link to="/admin/profile">自己紹介へ</Link>;
}

function renderProfile() {
  renderRoutes([{ path: "/admin/profile", Component: AdminProfilePage }], "/admin/profile");
}

const notFound = http.get("*/api/admin/profile", () =>
  HttpResponse.json({ title: "Not Found", status: 404, code: "PROFILE_NOT_FOUND" }, { status: 404 }),
);

test("初めて保存するときは If-None-Match: * を付けて送る", async () => {
  const headers: { ifMatch: string | null; ifNoneMatch: string | null }[] = [];
  let received: unknown;
  apiServer.use(
    notFound,
    http.put("*/api/admin/profile", async ({ request }) => {
      headers.push({ ifMatch: request.headers.get("If-Match"), ifNoneMatch: request.headers.get("If-None-Match") });
      received = await request.json();
      return HttpResponse.json({ version: headers.length });
    }),
  );

  renderProfile();
  expect(await screen.findByText(/自己紹介はまだありません/)).toBeVisible();
  await userEvent.type(screen.getByLabelText("名前"), "練習 花子");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));
  expect(await screen.findByText("保存しました。")).toBeVisible();
  await userEvent.type(screen.getByLabelText("名前"), "さん");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));

  await screen.findByText("保存しました。");
  expect(headers).toEqual([
    { ifMatch: null, ifNoneMatch: "*" },
    { ifMatch: '"1"', ifNoneMatch: null },
  ]);
  expect(received).toEqual({ name: "練習 花子さん", bio: "", links: [], career: [] });
});

test("登録済みなら、読んだときのバージョンを If-Match に付け、今も続く経歴の終わりは null で送る", async () => {
  let ifMatch: string | null = null;
  let received: unknown;
  apiServer.use(
    http.get("*/api/admin/profile", () => HttpResponse.json(saved)),
    http.put("*/api/admin/profile", async ({ request }) => {
      ifMatch = request.headers.get("If-Match");
      received = await request.json();
      return HttpResponse.json({ version: 3 });
    }),
  );

  renderProfile();
  await userEvent.click(await screen.findByRole("button", { name: "保存する" }));

  await screen.findByText("保存しました。");
  expect(ifMatch).toBe('"2"');
  expect(received).toEqual({
    name: "練習 太郎",
    bio: "練習用です。",
    links: [{ label: "GitHub", url: "https://github.com/example" }],
    career: [{ start: "2020-04", end: null, organization: "練習株式会社", role: "エンジニア", description: "" }],
  });
});

test("https 以外のリンクは、送らずに知らせる", async () => {
  apiServer.use(notFound);

  renderProfile();
  await userEvent.type(await screen.findByLabelText("名前"), "練習 花子");
  await userEvent.click(screen.getByRole("button", { name: "リンクを足す" }));
  await userEvent.type(screen.getByLabelText("表示名"), "ブログ");
  const url = screen.getByLabelText("URL");
  await userEvent.clear(url);
  await userEvent.type(url, "javascript:alert(1)");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));

  expect(await screen.findByText("https:// で始まる URL を入力してください")).toBeVisible();
});

test("経歴の終わりが始まりより前なら、送らずに知らせる", async () => {
  apiServer.use(http.get("*/api/admin/profile", () => HttpResponse.json(saved)));

  renderProfile();
  const end = await screen.findByLabelText("終わり");
  await userEvent.type(end, "2019-03");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));

  expect(await screen.findByText("終わりは始まりより前にできません")).toBeVisible();
});

test("保存したあとほかの画面から戻ると、保存した内容を読み直し、そのバージョンで送る", async () => {
  let current = saved;
  const ifMatches: (string | null)[] = [];
  apiServer.use(
    http.get("*/api/admin/profile", () => HttpResponse.json(current)),
    http.put("*/api/admin/profile", async ({ request }) => {
      ifMatches.push(request.headers.get("If-Match"));
      const body = (await request.json()) as Omit<AdminProfile["profile"], "updatedAt">;
      current = { version: current.version + 1, profile: { ...body, updatedAt: "2026-12-26T00:00:00Z" } };
      return HttpResponse.json({ version: current.version });
    }),
  );
  renderRoutes(
    [
      { path: "/admin/profile", Component: AdminProfilePageWithLinkAway },
      { path: "/admin", Component: LinkBack },
    ],
    "/admin/profile",
  );

  const name = await screen.findByLabelText("名前");
  await userEvent.clear(name);
  await userEvent.type(name, "練習 花子");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));
  await screen.findByText("保存しました。");
  await userEvent.click(screen.getByRole("link", { name: "ほかの画面へ" }));
  await userEvent.click(await screen.findByRole("link", { name: "自己紹介へ" }));

  expect(await screen.findByDisplayValue("練習 花子")).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));
  await screen.findByText("保存しました。");
  expect(ifMatches).toEqual(['"2"', '"3"']);
});
