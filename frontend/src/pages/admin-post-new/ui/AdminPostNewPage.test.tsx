import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { useParams } from "react-router";
import { expect, test } from "vitest";
import { rememberCsrfToken } from "@/shared/api";
import { apiServer, renderRoutes } from "@/shared/testing";
import { AdminPostNewPage } from "./AdminPostNewPage";

function EditPlaceholder() {
  return <p>編集画面 {useParams().id}</p>;
}

function renderNew() {
  renderRoutes(
    [
      { path: "/admin/posts/new", Component: AdminPostNewPage },
      { path: "/admin/posts/:id", Component: EditPlaceholder },
    ],
    "/admin/posts/new",
  );
}

async function fillIn(values: { title: string; slug: string; tags: string; body: string }) {
  await userEvent.type(screen.getByLabelText("タイトル"), values.title);
  await userEvent.type(screen.getByLabelText("slug"), values.slug);
  if (values.tags !== "") {
    await userEvent.type(screen.getByLabelText("タグ"), values.tags);
  }
  await userEvent.type(screen.getByLabelText("本文（Markdown）"), values.body);
}

test("下書きを保存すると、CSRF トークンを付けて送り、編集画面へ移る", async () => {
  rememberCsrfToken({ headerName: "X-CSRF-TOKEN", token: "token-1" });
  let received: unknown;
  let csrfHeader: string | null = null;
  apiServer.use(
    http.post("*/api/admin/posts", async ({ request }) => {
      received = await request.json();
      csrfHeader = request.headers.get("X-CSRF-TOKEN");
      return HttpResponse.json({ id: "post-1", version: 1, position: 10 });
    }),
  );

  renderNew();
  await fillIn({ title: "はじめての記事", slug: "first-post", tags: "java spring", body: "本文です" });
  await userEvent.click(screen.getByRole("button", { name: "下書きとして保存する" }));

  expect(await screen.findByText("編集画面 post-1")).toBeVisible();
  expect(received).toEqual({ title: "はじめての記事", slug: "first-post", tags: ["java", "spring"], body: "本文です" });
  expect(csrfHeader).toBe("token-1");
});

test("入力が規則に合わなければ、送らずに項目ごとに知らせる", async () => {
  renderNew();
  await fillIn({ title: "記事", slug: "Bad Slug", tags: "a", body: "本文" });
  await userEvent.click(screen.getByRole("button", { name: "下書きとして保存する" }));

  expect(await screen.findByText("英小文字と数字をハイフンでつないだ 3〜50 文字にします")).toBeVisible();
  expect(screen.getByLabelText("slug")).toHaveAttribute("aria-invalid", "true");
});

test("ほかの記事と slug が重なれば、slug の項目で知らせる", async () => {
  apiServer.use(
    http.post("*/api/admin/posts", () =>
      HttpResponse.json({ title: "Conflict", status: 409, code: "POST_SLUG_DUPLICATED" }, { status: 409 }),
    ),
  );

  renderNew();
  await fillIn({ title: "記事", slug: "first-post", tags: "", body: "本文" });
  await userEvent.click(screen.getByRole("button", { name: "下書きとして保存する" }));

  expect(await screen.findByText("この slug は、ほかの記事で使っています")).toBeVisible();
});

test("プレビューで本文を Markdown として表示する", async () => {
  renderNew();
  await userEvent.type(screen.getByLabelText("本文（Markdown）"), "## 見出し");
  await userEvent.click(screen.getByRole("button", { name: "プレビュー" }));

  expect(await screen.findByRole("heading", { level: 2, name: "見出し" })).toBeVisible();
});
