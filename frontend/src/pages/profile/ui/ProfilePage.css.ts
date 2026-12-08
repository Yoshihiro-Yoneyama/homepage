import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const profile = style({
  maxWidth: vars.width.article,
  marginInline: "auto",
});

export const name = style({
  margin: "28px 0 24px",
  color: vars.color.heading,
  fontSize: "clamp(1.625rem, 4.4vw, 2.25rem)",
  fontWeight: 900,
  lineHeight: 1.55,
});

export const heading = style({
  margin: "48px 0 16px",
  fontSize: "1.25rem",
  fontWeight: 700,
  "::before": { content: '"## "', fontFamily: vars.font.code, color: vars.color.accent, opacity: 0.8 },
});

export const links = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "8px 24px",
  margin: 0,
  padding: 0,
  listStyle: "none",
});

export const link = style({
  color: vars.color.accent,
  textUnderlineOffset: "4px",
});

export const career = style({
  margin: 0,
  padding: 0,
  listStyle: "none",
});

export const careerEntry = style({
  padding: "0 0 24px 24px",
  borderLeft: `2px solid color-mix(in srgb, ${vars.color.accent} 55%, transparent)`,
});

export const period = style({
  fontFamily: vars.font.code,
  fontVariantNumeric: "tabular-nums",
  fontSize: "0.8125rem",
  color: vars.color.muted,
});

export const organization = style({
  margin: "4px 0 0",
  fontSize: "1.0625rem",
  fontWeight: 700,
});

export const role = style({
  margin: 0,
  color: vars.color.muted,
});

export const description = style({
  margin: "8px 0 0",
  whiteSpace: "pre-line",
});

export const status = style({ color: vars.color.muted });
