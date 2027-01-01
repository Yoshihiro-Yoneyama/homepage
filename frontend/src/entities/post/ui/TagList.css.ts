import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const list = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "4px 12px",
  margin: 0,
  padding: 0,
  listStyle: "none",
  fontSize: "0.875rem",
});

export const link = style({
  color: vars.color.accent,
  textDecoration: "none",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
});
