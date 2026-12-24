import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { palette } from "../src/shared/theme/palette.ts";
import { layoutOf, renderDiagram, withNaturalSize, withPlainColors } from "./render-diagrams.ts";

test("svg の style 属性に書かれた変数を、使っている所の色に置き換え、style 属性をなくす", () => {
  const svg = `<svg id="a" style="--line:#ffffff;--node:var(--line)" role="img"><path stroke="var(--node)" fill="var(--none,#000000)"/></svg>`;

  expect(withPlainColors(svg)).toBe(`<svg id="a" role="img"><path stroke="#ffffff" fill="#000000"/></svg>`);
});

test("背景の明るさから計算する文字の色は、サイトの文字の色にする", () => {
  const svg = `<svg style="--label:color(from var(--fill) srgb r g b);--fill:#262865"><text fill="var(--label)"/></svg>`;

  expect(withPlainColors(svg)).toBe(`<svg><text fill="${palette.text}"/></svg>`);
});

test("img で置いたときに本来の大きさが分かるよう、viewBox の幅と高さを書く", () => {
  expect(withNaturalSize(`<svg viewBox="0 0 372 665" width="100%" role="img"></svg>`)).toBe(
    `<svg viewBox="0 0 372 665" width="372" height="665" role="img"></svg>`,
  );
});

test.each(
  globSync("src/**/*.mmd"),
)("%s は、CSP の style-src に触れず、決まった色だけを使う絵になる", async (path) => {
  const svg = await renderDiagram("diagram", readFileSync(path, "utf8"), layoutOf(path));

  expect(svg).toMatch(/^<svg [^>]*width="[\d.]+" height="[\d.]+"/);
  expect(svg).not.toMatch(/ style="|<style|var\(|color\(/);
  expect(svg).toContain(palette.accent);
});
