import { style } from "@vanilla-extract/css";
import { compactScreen, vars } from "@/shared/theme";
import { inset } from "./homeSection.css";

export const request = style({
  display: "none",
  padding: `28px ${inset} 40px`,
  borderTop: `1px solid ${vars.color.accent}`,
  "@media": { [compactScreen]: { display: "block" } },
});

export const note = style({
  margin: "12px 0 0",
  fontSize: "0.9375rem",
  color: vars.color.drawing.roomText,
});

export const mail = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "48px",
  fontSize: "1.125rem",
  color: vars.color.accent,
  textUnderlineOffset: "4px",
  overflowWrap: "anywhere",
});
