import { expect, test } from "vitest";
import { backLinkLabel, roomHeading } from "./sections";

test("戻るリンクの文は、英字で終わる部屋の名前のあとだけ空白を入れる", () => {
  expect(backLinkLabel("1F PLAN")).toBe("1F PLAN に戻る");
  expect(backLinkLabel("書庫")).toBe("書庫に戻る");
});

test("部屋のページの見出しは、部屋の名前と中身を — でつなぐ", () => {
  expect(roomHeading("entrance", "プロフィール")).toBe("玄関 — プロフィール");
});
