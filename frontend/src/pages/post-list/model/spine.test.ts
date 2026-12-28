import { expect, test } from "vitest";
import { spineTitleOf, spineWidthOf } from "./spine";

test.each([
  ["1 文字目から 10 字までの題名は、そのまま出す", "一二三四五六七八九十", "一二三四五六七八九十"],
  ["10 字を超えたら、10 字のあとに省略記号を付ける", "一二三四五六七八九十一", "一二三四五六七八九十…"],
  ["半角は 0.5 字と数える", "Spring Boot", "Spring Boot"],
  ["半角 20 文字を超えたら省略する", "abcdefghijklmnopqrstu", "abcdefghijklmnopqrst…"],
  ["全角と半角が混ざっていても、合わせて 10 字まで出す", "React Router v8でSPAからSSRへ移る", "React Router v8でSPA…"],
  ["アクセントの付いた文字も半角として数える", "Été à Rennes, déjà", "Été à Rennes, déjà"],
  ["省略記号の前に空白を残さない", "一二三四五六七八九 十", "一二三四五六七八九…"],
  ["つながった絵文字は、途中で切らない", "一二三四五六七八九👩‍💻続き", "一二三四五六七八九👩‍💻…"],
])("%s", (_, title, expected) => {
  expect(spineTitleOf(title)).toBe(expected);
});

test("背表紙の幅は、24px から、1 段を 8 冊で分けた幅までにする", () => {
  expect(spineWidthOf(0)).toBe("calc(24px + 0.000 * ((100% - 14px) / 8 - 24px))");
  expect(spineWidthOf(8000)).toBe("calc(24px + 1.000 * ((100% - 14px) / 8 - 24px))");
});
