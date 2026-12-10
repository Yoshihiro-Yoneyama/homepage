import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { useLocation } from "react-router";
import { expect, test } from "vitest";
import { apiServer, renderRoutes } from "@/shared/testing";
import { AdminLoginPage } from "./AdminLoginPage";

function CurrentPath() {
  const location = useLocation();
  return <p>今の場所 {`${location.pathname}${location.search}`}</p>;
}

function renderLogin(url: string) {
  renderRoutes(
    [
      { path: "/admin/login", Component: AdminLoginPage },
      { path: "*", Component: CurrentPath },
    ],
    url,
  );
}

async function logIn() {
  await userEvent.type(screen.getByLabelText("ログイン ID"), "admin");
  await userEvent.type(screen.getByLabelText("パスワード"), "secret");
  await userEvent.click(screen.getByRole("button", { name: "ログインする" }));
}

test("ログインすると、来ようとしていた管理画面へ移る", async () => {
  let received: unknown;
  apiServer.use(
    http.post("*/api/login", async ({ request }) => {
      received = await request.json();
      return HttpResponse.json({ headerName: "X-CSRF-TOKEN", token: "token-1" });
    }),
  );

  renderLogin("/admin/login?next=%2Fadmin%2Fprofile");
  await logIn();

  expect(await screen.findByText("今の場所 /admin/profile")).toBeVisible();
  expect(received).toEqual({ loginId: "admin", password: "secret" });
});

test("戻り先がサイトの外なら、管理画面のトップへ移る", async () => {
  apiServer.use(http.post("*/api/login", () => HttpResponse.json({ headerName: "X-CSRF-TOKEN", token: "t" })));

  renderLogin("/admin/login?next=https%3A%2F%2Fevil.example%2F");
  await logIn();

  expect(await screen.findByText("今の場所 /admin")).toBeVisible();
});

test("ID かパスワードが違えば知らせる", async () => {
  apiServer.use(
    http.post("*/api/login", () =>
      HttpResponse.json({ title: "Unauthorized", status: 401, code: "LOGIN_FAILED" }, { status: 401 }),
    ),
  );

  renderLogin("/admin/login");
  await logIn();

  expect(await screen.findByRole("alert")).toHaveTextContent("ログイン ID かパスワードが違います");
});

test("試行が続いて止められたら、待つように知らせる", async () => {
  apiServer.use(
    http.post("*/api/login", () =>
      HttpResponse.json({ title: "Too Many Requests", status: 429, code: "TOO_MANY_REQUESTS" }, { status: 429 }),
    ),
  );

  renderLogin("/admin/login");
  await logIn();

  expect(await screen.findByRole("alert")).toHaveTextContent("1 分ほど待ってから");
});

test("空のまま送ろうとすると、送らずに入力を求める", async () => {
  renderLogin("/admin/login");

  await userEvent.click(screen.getByRole("button", { name: "ログインする" }));

  expect(await screen.findByText("ログイン ID を入力してください")).toBeVisible();
  expect(screen.getByText("パスワードを入力してください")).toBeVisible();
});
