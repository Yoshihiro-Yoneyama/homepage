import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { Link } from "react-router";
import { expect, test } from "vitest";
import { apiServer, renderRoutes } from "@/shared/testing";
import type { AdminPublisher } from "../api/adminPublisher";
import { AdminPublisherPage } from "./AdminPublisherPage";

const saved: AdminPublisher = {
  version: 2,
  publisher: {
    name: "練習 太郎",
    address: "練習用の住所",
    phone: "+33 1 99 00 00 00",
    email: "contact@example.com",
    siren: "123456782",
    vatNumber: null,
    updatedAt: "2026-12-26T00:00:00Z",
  },
};

function AdminPublisherPageWithLinkAway() {
  return (
    <>
      <Link to="/admin">ほかの画面へ</Link>
      <AdminPublisherPage />
    </>
  );
}

function LinkBack() {
  return <Link to="/admin/publisher">運営者情報へ</Link>;
}

function renderPublisher() {
  renderRoutes([{ path: "/admin/publisher", Component: AdminPublisherPage }], "/admin/publisher");
}

const notFound = http.get("*/api/admin/publisher", () =>
  HttpResponse.json({ title: "Not Found", status: 404, code: "PUBLISHER_NOT_FOUND" }, { status: 404 }),
);

test("初めて保存するときは If-None-Match: * を付け、空の TVA 番号は null で送る", async () => {
  let ifNoneMatch: string | null = null;
  let received: unknown;
  apiServer.use(
    notFound,
    http.put("*/api/admin/publisher", async ({ request }) => {
      ifNoneMatch = request.headers.get("If-None-Match");
      received = await request.json();
      return HttpResponse.json({ version: 1 });
    }),
  );

  renderPublisher();
  expect(await screen.findByText("運営者情報はまだありません。")).toBeVisible();
  await userEvent.type(screen.getByLabelText("氏名"), "練習 花子");
  await userEvent.type(screen.getByLabelText("住所"), "練習用の住所");
  await userEvent.type(screen.getByLabelText("電話番号"), "+33 1 99 00 00 00");
  await userEvent.type(screen.getByLabelText("メールアドレス"), "contact@example.com");
  await userEvent.type(screen.getByLabelText("SIREN"), "123 456 782");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));

  expect(await screen.findByText("保存しました。")).toBeVisible();
  expect(ifNoneMatch).toBe("*");
  expect(received).toEqual({
    name: "練習 花子",
    address: "練習用の住所",
    phone: "+33 1 99 00 00 00",
    email: "contact@example.com",
    siren: "123 456 782",
    vatNumber: null,
  });
});

test("登録済みなら、読んだときのバージョンを If-Match に付けて送る", async () => {
  let ifMatch: string | null = null;
  apiServer.use(
    http.get("*/api/admin/publisher", () => HttpResponse.json(saved)),
    http.put("*/api/admin/publisher", ({ request }) => {
      ifMatch = request.headers.get("If-Match");
      return HttpResponse.json({ version: 3 });
    }),
  );

  renderPublisher();
  await userEvent.click(await screen.findByRole("button", { name: "保存する" }));

  await screen.findByText("保存しました。");
  expect(ifMatch).toBe('"2"');
});

test("打ち間違えた SIREN は、送らずに知らせる", async () => {
  apiServer.use(http.get("*/api/admin/publisher", () => HttpResponse.json(saved)));

  renderPublisher();
  const siren = await screen.findByLabelText("SIREN");
  await userEvent.clear(siren);
  await userEvent.type(siren, "123456789");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));

  expect(await screen.findByText("9 桁の SIREN を確かめてください")).toBeVisible();
});

test("ほかの画面で変わっていたら、読み込み直すボタンを出す", async () => {
  apiServer.use(
    http.get("*/api/admin/publisher", () => HttpResponse.json(saved)),
    http.put("*/api/admin/publisher", () =>
      HttpResponse.json({ title: "Precondition Failed", status: 412, code: "VERSION_CONFLICT" }, { status: 412 }),
    ),
  );

  renderPublisher();
  await userEvent.click(await screen.findByRole("button", { name: "保存する" }));

  expect(await screen.findByRole("button", { name: "最新の内容を読み込み直す" })).toBeVisible();
});

test("保存したあとほかの画面から戻ると、保存した内容を読み直し、そのバージョンで送る", async () => {
  let current = saved;
  const ifMatches: (string | null)[] = [];
  apiServer.use(
    http.get("*/api/admin/publisher", () => HttpResponse.json(current)),
    http.put("*/api/admin/publisher", async ({ request }) => {
      ifMatches.push(request.headers.get("If-Match"));
      const body = (await request.json()) as Omit<AdminPublisher["publisher"], "updatedAt">;
      current = { version: current.version + 1, publisher: { ...body, updatedAt: "2026-12-26T00:00:00Z" } };
      return HttpResponse.json({ version: current.version });
    }),
  );
  renderRoutes(
    [
      { path: "/admin/publisher", Component: AdminPublisherPageWithLinkAway },
      { path: "/admin", Component: LinkBack },
    ],
    "/admin/publisher",
  );

  const name = await screen.findByLabelText("氏名");
  await userEvent.clear(name);
  await userEvent.type(name, "練習 花子");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));
  await screen.findByText("保存しました。");
  await userEvent.click(screen.getByRole("link", { name: "ほかの画面へ" }));
  await userEvent.click(await screen.findByRole("link", { name: "運営者情報へ" }));

  expect(await screen.findByDisplayValue("練習 花子")).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));
  await screen.findByText("保存しました。");
  expect(ifMatches).toEqual(['"2"', '"3"']);
});
