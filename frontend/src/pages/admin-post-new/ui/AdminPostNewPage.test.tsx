import { cleanup, fireEvent, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { useParams } from "react-router";
import { afterEach, expect, test, vi } from "vitest";
import { keepUnsavedPost, newUnsavedPostKey } from "@/entities/admin-post";
import { EMPTY_POST } from "@/features/post-form";
import { rememberCsrfToken } from "@/shared/api";
import { apiServer, renderRoutes } from "@/shared/testing";
import { AdminPostNewPage } from "./AdminPostNewPage";

afterEach(() => vi.restoreAllMocks());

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

test("本文の文字数を、絵文字も 1 文字として、上限と並べて表示する", async () => {
  renderNew();
  const body = screen.getByLabelText("本文（Markdown）");
  expect(body).toHaveAccessibleDescription("0 / 100,000 文字");

  await userEvent.type(body, "猫😺\nです");

  expect(body).toHaveAccessibleDescription("5 / 100,000 文字");
});

test("プレビューで本文を Markdown として表示する", async () => {
  renderNew();
  await userEvent.type(screen.getByLabelText("本文（Markdown）"), "## 見出し");
  await userEvent.click(screen.getByRole("button", { name: "プレビュー" }));

  expect(await screen.findByRole("heading", { level: 2, name: "見出し" })).toBeVisible();
});

test("画像を貼ると、CSRF トークンを付けて送り、本文のカーソルの位置に差し込む", async () => {
  rememberCsrfToken({ headerName: "X-CSRF-TOKEN", token: "token-1" });
  const url = `/images/${"b".repeat(64)}.png`;
  let received = "";
  let csrfHeader: string | null = null;
  apiServer.use(
    http.post("*/api/admin/images", async ({ request }) => {
      csrfHeader = request.headers.get("X-CSRF-TOKEN");
      received = request.headers.get("Content-Type") ?? "";
      return HttpResponse.json({ url, width: 10, height: 10 }, { status: 201 });
    }),
  );

  renderNew();
  const body = screen.getByLabelText("本文（Markdown）");
  await userEvent.type(body, "前後");
  (body as HTMLTextAreaElement).setSelectionRange(1, 1);
  await userEvent.upload(screen.getByLabelText("貼る画像"), new File(["png"], "photo.png", { type: "image/png" }));

  await expect.poll(() => (body as HTMLTextAreaElement).value).toBe(`前![画像の説明](${url})後`);
  expect(received).toMatch(/^multipart\/form-data; boundary=/);
  expect(csrfHeader).toBe("token-1");
});

test("JPEG と PNG 以外の画像は送らずに知らせる", async () => {
  renderNew();
  await userEvent.upload(screen.getByLabelText("貼る画像"), new File(["gif"], "anim.gif", { type: "image/gif" }), {
    applyAccept: false,
  });

  expect(await screen.findByRole("alert")).toHaveTextContent("JPEG か PNG の画像を選んでください");
});

test("サーバーが画像を読めなければ知らせる", async () => {
  apiServer.use(
    http.post("*/api/admin/images", () =>
      HttpResponse.json({ title: "Unprocessable", status: 422, code: "IMAGE_UNREADABLE" }, { status: 422 }),
    ),
  );

  renderNew();
  await userEvent.upload(screen.getByLabelText("貼る画像"), new File(["x"], "broken.jpg", { type: "image/jpeg" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("画像を読み込めませんでした");
});

function closeAndOpenAgain() {
  cleanup();
  renderNew();
}

function keepFromOtherTab(title: string) {
  keepUnsavedPost(newUnsavedPostKey(), {
    postId: null,
    values: { ...EMPTY_POST, title },
    basedOn: EMPTY_POST,
  });
  fireEvent(window, new StorageEvent("storage"));
}

test("保存せずに閉じても、次に開いたときに続きから書ける", async () => {
  renderNew();
  await fillIn({ title: "書きかけの記事", slug: "half-written", tags: "java", body: "途中まで" });
  expect(screen.getByText("書きかけは、このブラウザに残しています")).toBeVisible();

  closeAndOpenAgain();
  expect(screen.getByLabelText("タイトル")).toHaveValue("");
  expect(screen.getByText(/「書きかけの記事」の書きかけが、このブラウザに残っています/)).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "続きから書く" }));

  expect(screen.getByLabelText("タイトル")).toHaveValue("書きかけの記事");
  expect(screen.getByLabelText("slug")).toHaveValue("half-written");
  expect(screen.getByLabelText("タグ")).toHaveValue("java");
  expect(screen.getByLabelText("本文（Markdown）")).toHaveValue("途中まで");
  expect(screen.getByText("保存していない変更があります")).toBeVisible();
  expect(screen.queryByRole("button", { name: "続きから書く" })).not.toBeInTheDocument();
});

test("続きから書いた分も、閉じたあとに残る", async () => {
  renderNew();
  await userEvent.type(screen.getByLabelText("本文（Markdown）"), "途中まで");
  closeAndOpenAgain();
  await userEvent.click(screen.getByRole("button", { name: "続きから書く" }));
  await userEvent.type(screen.getByLabelText("本文（Markdown）"), "、その続き");

  closeAndOpenAgain();
  await userEvent.click(screen.getByRole("button", { name: "続きから書く" }));

  expect(screen.getByLabelText("本文（Markdown）")).toHaveValue("途中まで、その続き");
});

test("保存できたら、書きかけを消す", async () => {
  apiServer.use(http.post("*/api/admin/posts", () => HttpResponse.json({ id: "post-1", version: 1, position: 10 })));
  renderNew();
  await fillIn({ title: "記事", slug: "first-post", tags: "", body: "本文" });
  await userEvent.click(screen.getByRole("button", { name: "下書きとして保存する" }));
  await screen.findByText("編集画面 post-1");

  closeAndOpenAgain();

  expect(screen.getByLabelText("タイトル")).toHaveValue("");
  expect(screen.queryByRole("button", { name: "続きから書く" })).not.toBeInTheDocument();
});

test("ログインが切れて保存できなくても、書きかけは残る", async () => {
  apiServer.use(
    http.post("*/api/admin/posts", () =>
      HttpResponse.json({ title: "Unauthorized", status: 401, code: "AUTHENTICATION_REQUIRED" }, { status: 401 }),
    ),
  );
  renderNew();
  await fillIn({ title: "記事", slug: "first-post", tags: "", body: "長い本文" });
  await userEvent.click(screen.getByRole("button", { name: "下書きとして保存する" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("ログインが切れました");

  closeAndOpenAgain();
  await userEvent.click(screen.getByRole("button", { name: "続きから書く" }));

  expect(screen.getByLabelText("本文（Markdown）")).toHaveValue("長い本文");
});

test("打った文字を全部消したら、書きかけも残さない", async () => {
  renderNew();
  const title = screen.getByLabelText("タイトル");
  await userEvent.type(title, "やめた記事");
  await userEvent.clear(title);

  closeAndOpenAgain();

  expect(screen.queryByRole("button", { name: "続きから書く" })).not.toBeInTheDocument();
});

test("書きかけは、確かめてから捨てる", async () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  renderNew();
  await userEvent.type(screen.getByLabelText("タイトル"), "捨てる記事");
  closeAndOpenAgain();
  await userEvent.click(screen.getByRole("button", { name: "捨てる" }));
  expect(screen.getByRole("button", { name: "続きから書く" })).toBeVisible();

  confirm.mockReturnValue(true);
  await userEvent.click(screen.getByRole("button", { name: "捨てる" }));
  expect(screen.queryByRole("button", { name: "続きから書く" })).not.toBeInTheDocument();

  closeAndOpenAgain();
  expect(screen.queryByRole("button", { name: "続きから書く" })).not.toBeInTheDocument();
});

test("ほかのタブの書きかけとは、互いに上書きしない", async () => {
  renderNew();
  await userEvent.type(screen.getByLabelText("タイトル"), "このタブの記事");
  keepFromOtherTab("ほかのタブの記事");
  expect(await screen.findByText(/「ほかのタブの記事」の書きかけ/)).toBeVisible();
  await userEvent.type(screen.getByLabelText("タイトル"), "の続き");

  closeAndOpenAgain();

  expect(screen.getByText(/「このタブの記事の続き」の書きかけ/)).toBeVisible();
  expect(screen.getByText(/「ほかのタブの記事」の書きかけ/)).toBeVisible();
});

test("書いている途中でほかの書きかけに切り替えても、書いていた分は残る", async () => {
  keepFromOtherTab("前の書きかけ");
  renderNew();
  await userEvent.type(screen.getByLabelText("タイトル"), "いま書いている記事");
  await userEvent.click(screen.getByRole("button", { name: "続きから書く" }));

  expect(screen.getByLabelText("タイトル")).toHaveValue("前の書きかけ");
  expect(screen.getByText(/「いま書いている記事」の書きかけ/)).toBeVisible();
  expect(screen.queryByText(/「前の書きかけ」の書きかけ/)).not.toBeInTheDocument();
});

test("ブラウザに残せなければ、閉じる前に保存するよう知らせる", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("容量がいっぱいです", "QuotaExceededError");
  });
  renderNew();
  await userEvent.type(screen.getByLabelText("タイトル"), "記事");

  expect(screen.getByRole("alert")).toHaveTextContent("書きかけをこのブラウザに残せませんでした");
  expect(screen.queryByText("書きかけは、このブラウザに残しています")).not.toBeInTheDocument();
});

test("保存しているあいだは、入力欄に打てない", async () => {
  let finishSaving = () => {};
  const saving = new Promise<void>((resolve) => {
    finishSaving = resolve;
  });
  apiServer.use(
    http.post("*/api/admin/posts", async () => {
      await saving;
      return HttpResponse.json({ id: "post-1", version: 1, position: 10 });
    }),
  );
  renderNew();
  await fillIn({ title: "記事", slug: "first-post", tags: "", body: "本文" });
  await userEvent.click(screen.getByRole("button", { name: "下書きとして保存する" }));
  await screen.findByRole("button", { name: "保存しています" });
  await userEvent.type(screen.getByLabelText("本文（Markdown）"), "追記");
  expect(screen.getByLabelText("本文（Markdown）")).toHaveValue("本文");

  finishSaving();
  expect(await screen.findByText("編集画面 post-1")).toBeVisible();
});
