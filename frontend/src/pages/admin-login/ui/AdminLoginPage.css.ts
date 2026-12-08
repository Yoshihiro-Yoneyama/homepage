import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const page = style({
  maxWidth: "24rem",
  margin: "0 auto",
  padding: "64px 16px",
});

export const heading = style({
  margin: "0 0 32px",
  fontFamily: vars.font.code,
  fontSize: "1.375rem",
  color: vars.color.heading,
});
