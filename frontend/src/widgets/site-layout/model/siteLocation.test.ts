import type { UIMatch } from "react-router";
import { expect, test } from "vitest";
import { siteLocationOf } from "./siteLocation";

function matchOf(pathname: string, handle: unknown, loaderData?: unknown): UIMatch {
  return { id: pathname, pathname, params: {}, loaderData, handle };
}

test("部屋を宣言したルートがなければ、ナビで選ぶ部屋はなく、パンくずは 1F PLAN だけにする", () => {
  expect(siteLocationOf([matchOf("/", undefined), matchOf("/nowhere", { crumb: () => "x" })])).toEqual({
    section: undefined,
    crumbs: [{ label: "1F PLAN", compactLabel: "ホーム", path: "/", current: false }],
  });
});

test("ホームでは、パンくずは今いる 1F PLAN だけにする", () => {
  expect(siteLocationOf([matchOf("/", { section: "home" })])).toEqual({
    section: "home",
    crumbs: [{ label: "1F PLAN", compactLabel: "ホーム", path: "/", current: true }],
  });
});

test("部屋のページでは、1F PLAN のあとに今いる部屋を並べる", () => {
  expect(siteLocationOf([matchOf("/work", { section: "atelier" })]).crumbs).toEqual([
    { label: "1F PLAN", compactLabel: "ホーム", path: "/", current: false },
    { label: "アトリエ — Works", path: "/work", current: true },
  ]);
});

test("いちばん深い宣言の部屋を使い、パンくずの最後にそのルートの名前を足す", () => {
  const location = siteLocationOf([
    matchOf("/", { section: "home" }),
    matchOf("/posts/first", { section: "library", crumb: () => "はじめての記事" }),
  ]);

  expect(location.section).toBe("library");
  expect(location.crumbs).toEqual([
    { label: "1F PLAN", compactLabel: "ホーム", path: "/", current: false },
    { label: "書庫 — Blog", path: "/posts", current: false },
    { label: "はじめての記事", path: "/posts/first", current: true },
  ]);
});

test("名前を作れないとき（読み込みが失敗したときなど）は、部屋までで止める", () => {
  const crumbs = siteLocationOf([matchOf("/posts/missing", { section: "library", crumb: () => undefined })]).crumbs;

  expect(crumbs.map((crumb) => [crumb.label, crumb.current])).toEqual([
    ["1F PLAN", false],
    ["書庫 — Blog", true],
  ]);
});

test("フッターのページでは、ナビで選ぶ部屋はなく、1F PLAN のあとに今いるページを並べる", () => {
  expect(siteLocationOf([matchOf("/legal", { footerPage: "legal" })])).toEqual({
    section: undefined,
    crumbs: [
      { label: "1F PLAN", compactLabel: "ホーム", path: "/", current: false },
      { label: "運営者情報", french: "Mentions légales", path: "/legal", current: true },
    ],
  });
});

test("フッターの表にないページの宣言は、宣言がないものとして扱う", () => {
  expect(siteLocationOf([matchOf("/terms", { footerPage: "terms" })]).crumbs).toEqual([
    { label: "1F PLAN", compactLabel: "ホーム", path: "/", current: false },
  ]);
});

test("部屋の表にない部屋の宣言は、宣言がないものとして扱う", () => {
  expect(siteLocationOf([matchOf("/attic", { section: "attic" })]).section).toBeUndefined();
});
