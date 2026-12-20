import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const fallback = style({
  maxWidth: vars.width.page,
  margin: "0 auto",
  padding: "28px clamp(16px, 5vw, 56px)",
  fontFamily: vars.font.code,
  fontSize: "0.875rem",
  letterSpacing: "0.1em",
  color: vars.color.muted,
});
