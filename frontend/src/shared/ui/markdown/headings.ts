import type { Root as HtmlRoot, RootContent } from "hast";
import type { Nodes } from "mdast";
import { toString as textOf } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

export type Heading = { readonly id: string; readonly depth: number; readonly text: string };

const parser = unified().use(remarkParse).use(remarkGfm);

function headingIdOf(index: number): string {
  return `section-${index + 1}`;
}

export function headingsOf(source: string): readonly Heading[] {
  const headings: Heading[] = [];
  const visit = (node: Nodes): void => {
    if (node.type === "heading" && (node.depth === 2 || node.depth === 3)) {
      headings.push({ id: headingIdOf(headings.length), depth: node.depth, text: textOf(node) });
    }
    if ("children" in node) {
      node.children.forEach(visit);
    }
  };
  visit(parser.parse(source));
  return headings.filter((heading) => heading.text !== "");
}

export function rehypeHeadingIds() {
  return (tree: HtmlRoot): void => {
    let count = 0;
    const visit = (node: HtmlRoot | RootContent): void => {
      if (node.type === "element" && /^h[23]$/.test(node.tagName) && node.properties.id === undefined) {
        node.properties.id = headingIdOf(count);
        node.properties.tabIndex = -1;
        count += 1;
      }
      if ("children" in node) {
        node.children.forEach(visit);
      }
    };
    visit(tree);
  };
}
