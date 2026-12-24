import { globSync, readFileSync, writeFileSync } from "node:fs";
import mermaid from "mermaid";
import { palette } from "../src/shared/theme/palette.ts";

type Layout = {
  readonly fontSize: number;
  readonly nodeSpacing: number;
  readonly rankSpacing: number;
  readonly padding: number;
};

const wide: Layout = { fontSize: 14, nodeSpacing: 30, rankSpacing: 32, padding: 10 };

const compact: Layout = { fontSize: 16, nodeSpacing: 12, rankSpacing: 28, padding: 7 };

const rootStyle = /^(<svg[^>]*?) style="([^"]*)"/;

const contrastFormula = "color(from ";

const reference = /^var\((--[\w-]+)(?:,([\s\S]*))?\)$/;

export function layoutOf(path: string): Layout {
  return path.endsWith("-compact.mmd") ? compact : wide;
}

export function withPlainColors(svg: string): string {
  const variables = new Map(
    (rootStyle.exec(svg)?.[2] ?? "")
      .split(/;(?=--)/)
      .map((declaration) => {
        const colon = declaration.indexOf(":");
        return [declaration.slice(0, colon), declaration.slice(colon + 1)] as const;
      }),
  );
  return svg
    .replace(rootStyle, "$1")
    .replace(/="(var\([^"]*\))"/g, (_, value: string) => `="${resolved(value, variables).replaceAll('"', "'")}"`);
}

function resolved(value: string, variables: ReadonlyMap<string, string>): string {
  if (value.startsWith(contrastFormula)) {
    return palette.text;
  }
  const match = reference.exec(value);
  if (match === null) {
    return value;
  }
  const [, name = "", fallback = "none"] = match;
  return resolved((variables.get(name) ?? fallback).trim(), variables);
}

export function withNaturalSize(svg: string): string {
  return svg.replace(
    /^(<svg[^>]*? viewBox="0 0 ([\d.]+) ([\d.]+)")([^>]*?) width="100%"/,
    '$1$4 width="$2" height="$3"',
  );
}

export async function renderDiagram(id: string, source: string, layout: Layout): Promise<string> {
  mermaid.initialize({
    theme: "base",
    htmlLabels: false,
    flowchart: {
      curve: "basis",
      wrappingWidth: 260,
      nodeSpacing: layout.nodeSpacing,
      rankSpacing: layout.rankSpacing,
      padding: layout.padding,
    },
    themeVariables: {
      fontFamily: "'Noto Sans JP', sans-serif",
      fontSize: `${layout.fontSize}px`,
      primaryColor: palette.codeBackground,
      primaryTextColor: palette.text,
      primaryBorderColor: palette.accent,
      lineColor: palette.muted,
      textColor: palette.text,
      clusterBkg: "transparent",
      clusterBorder: palette.drawing.furniture,
      titleColor: palette.heading,
      edgeLabelBackground: palette.background,
    },
  });
  const { svg } = await mermaid.render(id, source);
  return withNaturalSize(withPlainColors(svg));
}

if (import.meta.main) {
  for (const path of globSync("src/**/*.mmd")) {
    const id = path.replace(/^.*[\\/]|\.mmd$/g, "");
    const svg = await renderDiagram(id, readFileSync(path, "utf8"), layoutOf(path));
    writeFileSync(path.replace(/\.mmd$/, ".svg"), svg);
    console.log(`${path} を絵にしました`);
  }
}
