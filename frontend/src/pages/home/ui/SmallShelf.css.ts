import { style, styleVariants } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const shelf = style({
  gridColumn: "1 / -1",
  display: "flex",
  alignItems: "flex-end",
  gap: "1px",
  height: "34px",
  overflow: "hidden",
  marginTop: "8px",
  borderBottom: `4px solid ${vars.color.drawing.furniture}`,
});

const litEdge = `color-mix(in srgb, ${vars.color.text} 30%, transparent)`;
const shadedEdge = `color-mix(in srgb, ${vars.color.background} 55%, transparent)`;

const bookBase = style({
  flex: "none",
  borderRadius: "1px 1px 0 0",
  backgroundImage: `linear-gradient(90deg, ${litEdge} 1px, transparent 1px calc(100% - 1px), ${shadedEdge} calc(100% - 1px))`,
});

export const size = styleVariants({ short: { height: "22px" }, medium: { height: "24px" }, tall: { height: "26px" } });

export const book = styleVariants(vars.color.book, (backgroundColor) => [bookBase, { backgroundColor }]);
