import { globSync, readFileSync, writeFileSync } from "node:fs";
import mermaid from "mermaid";
import { palette } from "../src/shared/theme/palette.ts";

type Layout = {
  readonly fontSize: number;
  readonly nodeSpacing: number;
  readonly rankSpacing: number;
  readonly padding: number;
};

const wide: Layout = { fontSize: 14, nodeSpacing: 24, rankSpacing: 16, padding: 6 };

const compact: Layout = { fontSize: 16, nodeSpacing: 12, rankSpacing: 28, padding: 7 };

const rootStyle = /^(<svg[^>]*?) style="([^"]*)"/;

const contrastFormula = "color(from ";

type NodePaint = { readonly line: string; readonly lineWidth: string; readonly label: string };

const routeNode: NodePaint = { line: palette.text, lineWidth: "2px", label: palette.text };

const quietNode: NodePaint = { line: palette.drawing.furniture, lineWidth: "1px", label: palette.drawing.roomText };

const nodeId = /^<g class="node [^>]*? data-id="([^"]*)"/;

const reference = /^var\((--[\w-]+)(?:,([\s\S]*))?\)$/;

export function layoutOf(path: string): Layout {
  return path.endsWith("-compact.mmd") ? compact : wide;
}

export function withPlainColors(svg: string): string {
  const variables = new Map(
    (rootStyle.exec(svg)?.[2] ?? "").split(/;(?=--)/).map((declaration) => {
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

export function withRoute(svg: string): string {
  const parts = svg.split(/(?=<g class="(?:node|edge) )/);
  const nodesOnRoute = new Set(parts.filter(isRouteEdge).flatMap(endsOf));
  return parts
    .map((part) => {
      if (isRouteEdge(part)) {
        return routeEdge(part);
      }
      const node = nodeId.exec(part)?.[1];
      return node === undefined ? part : paintedNode(part, nodesOnRoute.has(node) ? routeNode : quietNode);
    })
    .join("");
}

function isRouteEdge(part: string): boolean {
  return /^<g class="edge [^"]*edge-thickness-thick/.test(part);
}

function endsOf(edge: string): readonly string[] {
  return /data-ast="e:([^"]+?)&gt;([^"]+?)"/.exec(edge)?.slice(1) ?? [];
}

function routeEdge(edge: string): string {
  return edge
    .replace(/<path (?!class="marker")[^>]*>/, (path) => painted(path, { stroke: palette.text, "stroke-width": "3px" }))
    .replace(/<path class="marker"[^>]*>/, (marker) => painted(marker, { fill: palette.text }));
}

function paintedNode(node: string, { line, lineWidth, label }: NodePaint): string {
  return node
    .replace(/<(?:rect|path)[^>]*>/g, (shape) => painted(shape, { stroke: line, "stroke-width": lineWidth }))
    .replace(/<text[^>]*>/, (text) => painted(text, { fill: label }));
}

function painted(tag: string, paint: Readonly<Record<string, string>>): string {
  return Object.entries(paint).reduce(
    (current, [name, value]) =>
      current.replace(new RegExp(` ${name}="[^"]*"`), "").replace(/^<\w+/, `$& ${name}="${value}"`),
    tag,
  );
}

export async function renderDiagram(id: string, source: string, layout: Layout): Promise<string> {
  mermaid.initialize({
    theme: "base",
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
      primaryBorderColor: palette.drawing.furniture,
      lineColor: palette.muted,
      textColor: palette.text,
      clusterBkg: "transparent",
      clusterBorder: palette.drawing.furniture,
      titleColor: palette.heading,
      edgeLabelBackground: palette.background,
    },
  });
  const { svg } = await mermaid.render(id, source);
  return withNaturalSize(withRoute(withPlainColors(svg)));
}

if (import.meta.main) {
  for (const path of globSync("src/**/*.mmd")) {
    const id = path.replace(/^.*[\\/]|\.mmd$/g, "");
    const svg = await renderDiagram(id, readFileSync(path, "utf8"), layoutOf(path));
    writeFileSync(path.replace(/\.mmd$/, ".svg"), svg);
    console.log(`${path} を絵にしました`);
  }
}
