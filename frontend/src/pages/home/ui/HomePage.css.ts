import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const tagline = style({
  margin: 0,
  padding: "12px 20px",
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  letterSpacing: "0.04em",
  color: vars.color.text,
});
