import * as v from "valibot";
import { expect, test } from "vitest";
import { EMPTY_PROFILE, profileFormSchema } from "./profileForm";

function withLinkLabel(label: string) {
  return { ...EMPTY_PROFILE, name: "練習 太郎", links: [{ label, url: "https://example.com" }] };
}

test("リンクの表示名は、絵文字も 1 文字として 50 文字まで書ける", () => {
  expect(v.safeParse(profileFormSchema, withLinkLabel("😺".repeat(50))).success).toBe(true);

  const tooLong = v.safeParse(profileFormSchema, withLinkLabel("あ".repeat(51)));
  expect(tooLong.success).toBe(false);
  expect(tooLong.issues?.map((issue) => issue.message)).toContain("表示名は 50 文字までにします");
});
