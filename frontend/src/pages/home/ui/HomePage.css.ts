import { style } from "@vanilla-extract/css";
import { compactScreen, vars } from "@/shared/theme";

export const tagline = style({
  margin: 0,
  padding: "12px 20px",
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  letterSpacing: "0.04em",
  color: vars.color.text,
});

export const roomList = style({
  margin: 0,
  padding: 0,
  listStyle: "none",
  borderTop: `1px solid ${vars.color.line}`,
});

export const room = style({
  display: "grid",
  gridTemplateColumns: "7rem 1fr",
  alignItems: "baseline",
  paddingBlock: "14px",
  borderBottom: `1px solid ${vars.color.line}`,
  color: vars.color.text,
  textDecoration: "none",
  ":hover": { backgroundColor: `color-mix(in srgb, ${vars.color.raised} 60%, transparent)` },
});

export const plate = style({
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  color: vars.color.accent,
});

export const compactOnly = style({
  display: "none",
  padding: "20px clamp(20px, 4vw, 48px) 0",
  "@media": { [compactScreen]: { display: "block" } },
});
