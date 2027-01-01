import type { UIMatch } from "react-router";
import { expect, test } from "vitest";
import { siteLocationOf } from "./siteLocation";

function matchOf(pathname: string, handle: unknown, loaderData?: unknown): UIMatch {
  return { id: pathname, pathname, params: {}, loaderData, handle };
}

function locationOf(matches: readonly UIMatch[]) {
  return siteLocationOf(matches, null);
}

test("部屋を宣言したルートがなければ、ナビで選ぶ部屋はなく、パンくずはホームだけにする", () => {
  expect(locationOf([matchOf("/", undefined), matchOf("/nowhere", { crumb: () => "x" })])).toEqual({
    section: undefined,
    crumbs: [{ label: "ホーム", path: "/", current: false }],
  });
});

test("ホームでは、パンくずは今いるホームだけにする", () => {
  expect(locationOf([matchOf("/", { section: "home" })])).toEqual({
    section: "home",
    crumbs: [{ label: "ホーム", path: "/", current: true }],
  });
});

test("部屋のページでは、ホームのあとに今いる部屋を並べる", () => {
  expect(locationOf([matchOf("/work", { section: "atelier" })]).crumbs).toEqual([
    { label: "ホーム", path: "/", current: false },
    { label: "アトリエ", path: "/work", current: true },
  ]);
});

test("いちばん深い宣言の部屋を使い、パンくずの最後にそのルートの名前を足す", () => {
  const location = locationOf([
    matchOf("/", { section: "home" }),
    matchOf("/posts/first", { section: "library", crumb: () => "はじめての記事" }),
  ]);

  expect(location.section).toBe("library");
  expect(location.crumbs).toEqual([
    { label: "ホーム", path: "/", current: false },
    { label: "書庫", path: "/posts", current: false },
    { label: "はじめての記事", path: "/posts/first", current: true },
  ]);
});

test("履歴から部屋の検索条件を読むルートでは、パンくずの部屋のリンクに付ける", () => {
  const roomSearch = (historyState: unknown) => `?shelf=${historyState}`;
  const match = matchOf("/posts/first", { section: "library", crumb: () => "はじめての記事", roomSearch });

  expect(siteLocationOf([match], 2).crumbs.map((crumb) => crumb.path)).toEqual(["/", "/posts?shelf=2", "/posts/first"]);
});

test("名前を作れないとき（読み込みが失敗したときなど）は、部屋までで止める", () => {
  const crumbs = locationOf([matchOf("/posts/missing", { section: "library", crumb: () => undefined })]).crumbs;

  expect(crumbs.map((crumb) => [crumb.label, crumb.current])).toEqual([
    ["ホーム", false],
    ["書庫", true],
  ]);
});

test("フッターのページでは、ナビで選ぶ部屋はなく、ホームのあとに今いるページを並べる", () => {
  expect(locationOf([matchOf("/legal", { footerPage: "legal" })])).toEqual({
    section: undefined,
    crumbs: [
      { label: "ホーム", path: "/", current: false },
      { label: "運営者情報", path: "/legal", current: true },
    ],
  });
});

test("フッターの表にないページの宣言は、宣言がないものとして扱う", () => {
  expect(locationOf([matchOf("/terms", { footerPage: "terms" })]).crumbs).toEqual([
    { label: "ホーム", path: "/", current: false },
  ]);
});

test("部屋の表にない部屋の宣言は、宣言がないものとして扱う", () => {
  expect(locationOf([matchOf("/attic", { section: "attic" })]).section).toBeUndefined();
});
