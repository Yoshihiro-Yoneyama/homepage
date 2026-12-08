import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const article = style({
  maxWidth: vars.width.article,
  marginInline: "auto",
});

export const back = style({
  fontSize: "0.875rem",
  color: vars.color.accent,
  textDecoration: "none",
});

export const title = style({
  margin: "28px 0 18px",
  color: vars.color.heading,
  textWrap: "balance",
  wordBreak: "auto-phrase",
  fontSize: "clamp(1.625rem, 4.4vw, 2.25rem)",
  fontWeight: 900,
  lineHeight: 1.55,
  letterSpacing: "0.01em",
});

export const meta = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "6px 18px",
  fontSize: "0.875rem",
  color: vars.color.muted,
  marginBottom: "36px",
});

export const time = style({
  fontFamily: vars.font.code,
  fontVariantNumeric: "tabular-nums",
});
