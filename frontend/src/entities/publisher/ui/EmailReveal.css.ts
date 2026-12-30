import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const reveal = style({
  padding: 0,
  border: "none",
  background: "none",
  font: "inherit",
  color: vars.color.accent,
  textDecoration: "underline",
  textUnderlineOffset: "4px",
  cursor: "pointer",
});
