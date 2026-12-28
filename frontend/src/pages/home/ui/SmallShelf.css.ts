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

const bookBase = style({ flex: "none", height: "26px" });

export const book = styleVariants(vars.color.book, (backgroundColor) => [bookBase, { backgroundColor }]);
