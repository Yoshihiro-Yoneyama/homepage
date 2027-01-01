import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { palette } from "../src/shared/theme/palette.ts";
import { layoutOf, renderDiagram, withNaturalSize, withPlainColors, withRoute } from "./render-diagrams.ts";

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

test.each(globSync("src/**/*.mmd"))("%s は、CSP の style-src に触れず、決まった色だけを使う絵になる", async (path) => {
  const svg = await renderDiagram("diagram", readFileSync(path, "utf8"), layoutOf(path));

  expect(svg).toMatch(/^<svg [^>]*width="[\d.]+" height="[\d.]+"/);
  expect(svg).not.toMatch(/ style="|<style|var\(|color\(/);
  expect(svg).toContain(`stroke="${palette.drawing.furniture}"`);
});

test("太い矢印の道と、その両端の箱だけを、白い線で目立たせる", () => {
  const edge = (thickness: string, ends: string) =>
    `<g class="edge flowchart-link edge-thickness-${thickness}" data-ast="${ends}"><path d="M0,0"/><path class="marker" fill="#a9aacc"/></g>`;
  const node = (id: string) => `<g class="node default" data-id="${id}"><rect stroke="#000000"/><text>${id}</text></g>`;
  const quiet = edge("normal", "e:b&gt;c");

  const svg = withRoute(`<svg>${edge("thick", "e:a&gt;b")}${quiet}${node("a")}${node("b")}${node("c")}</svg>`);

  expect(svg).toContain(`<path stroke-width="3px" stroke="${palette.text}" d="M0,0"/>`);
  expect(svg).toContain(`<path fill="${palette.text}" class="marker"/>`);
  expect(svg).toContain(quiet);
  expect(svg.match(/<rect stroke-width="2px"/g)).toHaveLength(2);
  expect(svg).toContain(
    `<rect stroke-width="1px" stroke="${palette.drawing.furniture}"/><text fill="${palette.drawing.roomText}">c</text>`,
  );
});

test.each([
  ["src/pages/work/model/diagrams/site.mmd", 7, 8],
  ["src/pages/work/model/diagrams/site-compact.mmd", 5, 6],
])("%s では、記事を開いたときに通る道が太い白の線になる", async (path, edges, nodes) => {
  const svg = await renderDiagram("diagram", readFileSync(path, "utf8"), layoutOf(path));

  expect(svg.match(/<path [^>]*stroke-width="3px"/g)).toHaveLength(edges);
  expect(svg.match(new RegExp(`<text fill="${palette.text}"`, "g"))).toHaveLength(nodes);
});
