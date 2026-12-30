import { focusManager } from "@tanstack/react-query";
import { cleanup, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { afterEach, expect, test, vi } from "vitest";
import { type AdminPost, keepUnsavedPost, newUnsavedPostKey, unsavedPostsOf } from "@/entities/admin-post";
import { apiServer, renderRoutes } from "@/shared/testing";
import { AdminPostEditPage } from "./AdminPostEditPage";

afterEach(() => {
  vi.restoreAllMocks();
  focusManager.setFocused(undefined);
});

const draft: AdminPost = {
  id: "post-1",
  version: 3,
  status: "DRAFT",
  slug: "first-post",
  title: "はじめての記事",
  body: "本文です",
  tags: ["java"],
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  firstPublishedAt: null,
};

function serve(post: AdminPost, status: "CAUGHT_UP" | "LAGGING" | "HALTED" = "CAUGHT_UP") {
  return http.get("*/api/admin/posts/post-1", () => HttpResponse.json({ post, readModel: { status } }));
}

function EditPost() {
  return <AdminPostEditPage id="post-1" />;
}

function PostList() {
  return <p>記事の一覧</p>;
}

function renderEdit() {
  renderRoutes(
    [
      { path: "/admin/posts/:id", Component: EditPost },
      { path: "/admin", Component: PostList },
    ],
    "/admin/posts/post-1",
  );
}

test("保存は、読んだときのバージョンを If-Match に付けて送る", async () => {
  let ifMatch: string | null = null;
  let received: unknown;
  apiServer.use(
    serve(draft),
    http.put("*/api/admin/posts/post-1", async ({ request }) => {
      ifMatch = request.headers.get("If-Match");
      received = await request.json();
      return HttpResponse.json({ id: "post-1", version: 4, position: 20 });
    }),
  );

  renderEdit();
  const title = await screen.findByLabelText("タイトル");
  await userEvent.clear(title);
  await userEvent.type(title, "書き直した記事");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));

  await screen.findByRole("button", { name: "公開する" });
  expect(ifMatch).toBe('"3"');
  expect(received).toEqual({ title: "書き直した記事", slug: "first-post", tags: ["java"], body: "本文です" });
  expect(screen.queryByText("保存していない変更があります")).not.toBeInTheDocument();
});

test("保存、公開、非公開は、それぞれ直前の応答のバージョンを送る", async () => {
  const ifMatches: (string | null)[] = [];
  apiServer.use(
    serve(draft),
    http.put("*/api/admin/posts/post-1", ({ request }) => {
      ifMatches.push(request.headers.get("If-Match"));
      return HttpResponse.json({ id: "post-1", version: 4, position: 20 });
    }),
    http.post("*/api/admin/posts/post-1/publish", ({ request }) => {
      ifMatches.push(request.headers.get("If-Match"));
      return HttpResponse.json({ id: "post-1", version: 5, position: 21 });
    }),
    http.post("*/api/admin/posts/post-1/unpublish", ({ request }) => {
      ifMatches.push(request.headers.get("If-Match"));
      return HttpResponse.json({ id: "post-1", version: 6, position: 22 });
    }),
  );

  renderEdit();
  await userEvent.type(await screen.findByLabelText("本文（Markdown）"), "。追記");
  expect(screen.getByRole("button", { name: "公開する" })).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));
  await userEvent.click(await screen.findByRole("button", { name: "公開する" }));

  expect(await screen.findByRole("button", { name: "非公開にする" })).toBeVisible();
  expect(screen.getByText("公開中")).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "非公開にする" }));

  expect(await screen.findByRole("button", { name: "公開する" })).toBeVisible();
  expect(ifMatches).toEqual(['"3"', '"4"', '"5"']);
});

test("ほかで変更されていれば知らせ、読み込み直せるようにする", async () => {
  apiServer.use(
    serve(draft),
    http.put("*/api/admin/posts/post-1", () =>
      HttpResponse.json({ title: "Precondition Failed", status: 412, code: "VERSION_CONFLICT" }, { status: 412 }),
    ),
  );

  renderEdit();
  await userEvent.type(await screen.findByLabelText("タイトル"), "！");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("ほかの画面で変更されました");
  apiServer.use(serve({ ...draft, version: 4, title: "ほかで直した記事" }));
  await userEvent.click(screen.getByRole("button", { name: "最新の内容を読み込み直す" }));

  expect(await screen.findByDisplayValue("ほかで直した記事")).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByText(/書きかけのあとに、記事の内容が変わっています/)).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "続きから書く" }));
  expect(screen.getByLabelText("タイトル")).toHaveValue("はじめての記事！");
});

test("削除は確かめてから送り、記事の一覧へ戻る", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  let ifMatch: string | null = null;
  apiServer.use(
    serve(draft),
    http.delete("*/api/admin/posts/post-1", ({ request }) => {
      ifMatch = request.headers.get("If-Match");
      return HttpResponse.json({ id: "post-1", version: 4, position: 30 });
    }),
  );

  renderEdit();
  await userEvent.type(await screen.findByLabelText("本文（Markdown）"), "。追記");
  await userEvent.click(screen.getByRole("button", { name: "削除する" }));

  expect(await screen.findByText("記事の一覧")).toBeVisible();
  expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining("はじめての記事"));
  expect(ifMatch).toBe('"3"');
  expect(unsavedPostsOf("post-1")).toEqual([]);
});

test("削除を取りやめれば送らない", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(false);
  apiServer.use(serve(draft));

  renderEdit();
  await userEvent.click(await screen.findByRole("button", { name: "削除する" }));

  expect(screen.getByLabelText("タイトル")).toBeVisible();
});

test("反映が追いついたら、最新の内容を読み込むボタンを出す", async () => {
  let checks = 0;
  apiServer.use(
    serve(draft, "LAGGING"),
    http.get("*/api/admin/read-models/posts", () => {
      checks += 1;
      return HttpResponse.json({ status: checks === 1 ? "LAGGING" : "CAUGHT_UP" });
    }),
  );

  renderEdit();

  expect(await screen.findByText(/保存した内容を反映しています/)).toBeVisible();
  expect(await screen.findByRole("button", { name: "最新の内容を読み込む" }, { timeout: 4000 })).toBeVisible();
});

test("反映が止まっていれば知らせる", async () => {
  apiServer.use(serve(draft, "HALTED"));

  renderEdit();

  expect(await screen.findByRole("alert")).toHaveTextContent("反映が止まっています");
});

test("作ったばかりの記事がまだ反映されていなければ、1 秒おきに読み直して表示する", async () => {
  let reads = 0;
  apiServer.use(
    http.get("*/api/admin/posts/post-1", () => {
      reads += 1;
      return reads === 1
        ? HttpResponse.json({ title: "Service Unavailable", status: 503, code: "READ_MODEL_LAGGING" }, { status: 503 })
        : HttpResponse.json({ post: draft, readModel: { status: "CAUGHT_UP" } });
    }),
  );

  renderEdit();

  expect(await screen.findByLabelText("タイトル", {}, { timeout: 3000 })).toHaveValue("はじめての記事");
  expect(reads).toBe(2);
});

test("保存せずに閉じても、次に開いたときに続きから書け、保存するまで公開はできない", async () => {
  apiServer.use(serve(draft));
  renderEdit();
  await userEvent.type(await screen.findByLabelText("本文（Markdown）"), "。追記");

  cleanup();
  renderEdit();
  expect(await screen.findByLabelText("本文（Markdown）")).toHaveValue("本文です");
  expect(screen.queryByText(/記事の内容が変わっています/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "続きから書く" }));

  expect(screen.getByLabelText("本文（Markdown）")).toHaveValue("本文です。追記");
  expect(screen.getByRole("button", { name: "公開する" })).toBeDisabled();
});

test("ほかの記事と、新しい記事の書きかけは出さない", async () => {
  const values = { title: "別の記事", slug: "", tags: "", body: "" };
  for (const postId of [null, "post-2"]) {
    keepUnsavedPost(newUnsavedPostKey(), { postId, values, basedOn: { ...values, title: "" } });
  }
  apiServer.use(serve(draft));

  renderEdit();

  expect(await screen.findByLabelText("タイトル")).toBeVisible();
  expect(screen.queryByRole("button", { name: "続きから書く" })).not.toBeInTheDocument();
});

test("保存済みの内容と同じ書きかけは出さない", async () => {
  const values = { title: draft.title, slug: draft.slug, tags: "java,", body: draft.body };
  keepUnsavedPost(newUnsavedPostKey(), { postId: "post-1", values, basedOn: { ...values, body: "前の本文" } });
  apiServer.use(serve(draft));

  renderEdit();

  expect(await screen.findByLabelText("タイトル")).toBeVisible();
  expect(screen.queryByRole("button", { name: "続きから書く" })).not.toBeInTheDocument();
});

test("タグの大文字と小文字だけを書き換えた書きかけも出す", async () => {
  const values = { title: draft.title, slug: draft.slug, tags: "Java", body: draft.body };
  keepUnsavedPost(newUnsavedPostKey(), { postId: "post-1", values, basedOn: values });
  apiServer.use(serve(draft));

  renderEdit();

  expect(await screen.findByRole("button", { name: "続きから書く" })).toBeVisible();
});

test("保存して書き続けているあいだに別の画面から戻っても、入力欄は書いたまま残る", async () => {
  let saved = draft;
  let reads = 0;
  apiServer.use(
    http.get("*/api/admin/posts/post-1", () => {
      reads += 1;
      return HttpResponse.json({ post: saved, readModel: { status: "CAUGHT_UP" } });
    }),
    http.put("*/api/admin/posts/post-1", () => {
      saved = { ...draft, version: 4, body: "本文です。追記" };
      return HttpResponse.json({ id: "post-1", version: 4, position: 1000 });
    }),
  );
  renderEdit();
  const body = await screen.findByLabelText("本文（Markdown）");
  await userEvent.type(body, "。追記");
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));
  await expect.poll(() => screen.queryByText("保存していない変更があります")).toBeNull();
  await userEvent.type(body, "。さらに追記");

  focusManager.setFocused(false);
  focusManager.setFocused(true);
  await expect.poll(() => reads).toBeGreaterThanOrEqual(3);

  expect(await screen.findByLabelText("本文（Markdown）")).toHaveValue("本文です。追記。さらに追記");
});
