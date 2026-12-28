import { afterEach, expect, test, vi } from "vitest";
import {
  forgetAllUnsavedPosts,
  forgetUnsavedPost,
  forgetUnsavedPostsOf,
  hasUnsavedPosts,
  keepUnsavedPost,
  newUnsavedPostKey,
  unsavedPostsOf,
} from "./unsavedPost";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const empty = { title: "", slug: "", tags: "", body: "" };

function keep(postId: string | null, title: string): string {
  const key = newUnsavedPostKey();
  keepUnsavedPost(key, { postId, values: { ...empty, title }, basedOn: empty });
  return key;
}

function titlesOf(postId: string | null) {
  return unsavedPostsOf(postId).map((unsaved) => unsaved.values.title);
}

test("新しい記事と、それぞれの記事の書きかけを分けて残す", () => {
  keep(null, "新しい記事");
  keep("post-1", "1 つ目の記事");
  keep("post-2", "2 つ目の記事");

  expect(titlesOf(null)).toEqual(["新しい記事"]);
  expect(titlesOf("post-1")).toEqual(["1 つ目の記事"]);
  expect(titlesOf("post-2")).toEqual(["2 つ目の記事"]);
});

test("同じ鍵で残すと、前の書きかけを置き換える", () => {
  const key = keep(null, "書きかけ");
  keepUnsavedPost(key, { postId: null, values: { ...empty, title: "続き" }, basedOn: empty });

  expect(titlesOf(null)).toEqual(["続き"]);
});

test("書きかけは、残した時刻の新しい順に並べる", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime("2026-12-28T20:00:00Z");
  keep(null, "先に書いた");
  vi.setSystemTime("2026-12-28T21:00:00Z");
  keep(null, "あとに書いた");

  expect(titlesOf(null)).toEqual(["あとに書いた", "先に書いた"]);
  expect(unsavedPostsOf(null)[0]?.keptAt).toBe("2026-12-28T21:00:00.000Z");
});

test("1 つだけ、1 つの記事の分だけ、全部を選んで消せる", () => {
  const key = keep(null, "消す");
  keep(null, "残す");
  keep("post-1", "記事の書きかけ");

  forgetUnsavedPost(key);
  expect(titlesOf(null)).toEqual(["残す"]);

  forgetUnsavedPostsOf("post-1");
  expect(titlesOf("post-1")).toEqual([]);
  expect(hasUnsavedPosts()).toBe(true);

  forgetAllUnsavedPosts();
  expect(hasUnsavedPosts()).toBe(false);
});

test("書きかけでないデータには触らない", () => {
  localStorage.setItem("other", "ほかのデータ");
  keep(null, "書きかけ");

  forgetAllUnsavedPosts();

  expect(localStorage.getItem("other")).toBe("ほかのデータ");
});

test.each([
  ["JSON でない", "{"],
  ["形が違う", JSON.stringify({ postId: null, values: { title: "タイトルだけ" } })],
])("%s データは読み飛ばす", (_, stored) => {
  localStorage.setItem(newUnsavedPostKey(), stored);
  keep(null, "読める書きかけ");

  expect(titlesOf(null)).toEqual(["読める書きかけ"]);
});

test("ブラウザに書き込めなければ、残せなかったことを返す", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("容量がいっぱいです", "QuotaExceededError");
  });

  expect(keepUnsavedPost(newUnsavedPostKey(), { postId: null, values: empty, basedOn: empty })).toBe(false);
});
