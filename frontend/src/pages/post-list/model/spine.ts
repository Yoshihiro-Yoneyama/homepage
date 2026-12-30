import { bookThicknessOf } from "@/entities/post";
import { booksPerTier, spineGap } from "./shelfSize";

export const longestTitle = 10;
const halfWidth = /^[\u0020-\u024f\uff61-\uff9f]/;
const graphemes = new Intl.Segmenter("ja", { granularity: "grapheme" });

function widthOf(char: string): number {
  return halfWidth.test(char) ? 0.5 : 1;
}

export function spineTitleOf(title: string): string {
  const chars = Array.from(graphemes.segment(title), ({ segment }) => segment);
  const fitting = chars.filter(
    (_, index) => chars.slice(0, index + 1).reduce((sum, char) => sum + widthOf(char), 0) <= longestTitle,
  );
  return fitting.length === chars.length ? title : `${fitting.join("").trimEnd()}…`;
}

const thinnest = 24;

export function spineWidthOf(length: number): string {
  const slot = `(100% - ${spineGap * (booksPerTier - 1)}px) / ${booksPerTier}`;
  return `calc(${thinnest}px + ${bookThicknessOf(length).toFixed(3)} * (${slot} - ${thinnest}px))`;
}
