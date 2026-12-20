import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const visuallyHidden = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
});

export const intro = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "12px 24px",
  margin: "8px 0 32px",
  padding: "16px 20px",
  border: `1px solid ${vars.color.line}`,
  backgroundColor: `color-mix(in srgb, ${vars.color.codeBackground} 60%, transparent)`,
});

export const tagline = style({
  margin: 0,
  fontFamily: vars.font.code,
  fontSize: "0.875rem",
  color: vars.color.muted,
});

export const primaryLink = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "44px",
  padding: "0 18px",
  borderRadius: "6px",
  fontWeight: 700,
  color: vars.color.background,
  backgroundColor: vars.color.heading,
  textDecoration: "none",
});
