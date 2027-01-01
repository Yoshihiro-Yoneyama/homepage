import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const text = style({ margin: "0 0 12px", color: vars.color.drawing.roomText });

export const links = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "0 28px",
  margin: 0,
  padding: 0,
  listStyle: "none",
});

export const link = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "44px",
  color: vars.color.accent,
  textUnderlineOffset: "4px",
});
