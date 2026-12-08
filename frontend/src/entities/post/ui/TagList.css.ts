import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const list = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "4px 12px",
  margin: 0,
  padding: 0,
  listStyle: "none",
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
});

export const link = style({
  color: vars.color.accent,
  textDecoration: "none",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
});
