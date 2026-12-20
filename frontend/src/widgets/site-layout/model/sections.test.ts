import { expect, test } from "vitest";
import { backLinkLabel, roomHeading, sectionOf } from "./sections";

test("戻るリンクの文は、英字で終わる部屋の名前のあとだけ空白を入れる", () => {
  expect(backLinkLabel(sectionOf("home"))).toBe("1F PLAN に戻る");
  expect(backLinkLabel(sectionOf("library"))).toBe("書庫に戻る");
});

test("部屋のページの見出しは、部屋の名前と中身を — でつなぐ", () => {
  expect(roomHeading("study", "経歴と技術スタック")).toBe("書斎 — 経歴と技術スタック");
});
