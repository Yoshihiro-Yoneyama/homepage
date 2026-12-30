import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const inset = "clamp(20px, 4vw, 48px)";

export const heading = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "4px 14px",
  margin: 0,
  fontFamily: vars.font.body,
  fontSize: "1.375rem",
  fontWeight: 400,
  letterSpacing: "0.04em",
  color: vars.color.text,
});
