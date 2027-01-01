import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const table = style({
  margin: 0,
  borderTop: `1px solid ${vars.color.accent}`,
  fontSize: "0.875rem",
});

export const row = style({
  display: "grid",
  gridTemplateColumns: "7rem minmax(0, 1fr)",
  borderBottom: `1px dashed ${vars.color.line}`,
});

export const label = style({
  padding: "12px 0",
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  letterSpacing: "0.1em",
  color: vars.color.muted,
});

export const value = style({ margin: 0, padding: "12px 0", fontFamily: vars.font.code });
