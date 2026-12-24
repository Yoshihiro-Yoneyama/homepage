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

export const introduction = style({
  margin: "0 0 12px",
  fontSize: "1.125rem",
  lineHeight: 1.7,
  color: vars.color.text,
});

export const introductionLine = style({ display: "block" });

export const roomList = style({
  margin: 0,
  padding: 0,
  listStyle: "none",
  borderTop: `1px solid ${vars.color.text}`,
});

export const room = style({
  display: "grid",
  gridTemplateColumns: "7.5rem minmax(0, 1fr)",
  alignItems: "baseline",
  gap: "2px 12px",
  paddingBlock: "14px",
  borderBottom: `1px solid ${vars.color.line}`,
  textDecoration: "none",
  ":hover": { backgroundColor: `color-mix(in srgb, ${vars.color.raised} 60%, transparent)` },
});

export const plate = style({
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  letterSpacing: "0.1em",
  color: vars.color.accent,
});

export const roomTitle = style({ fontWeight: 700, color: vars.color.heading });

export const roomHint = style({ gridColumn: 2, fontSize: "0.875rem", color: vars.color.drawing.roomText });

export const compactOnly = style({
  display: "none",
  padding: "24px clamp(20px, 4vw, 48px) 0",
  "@media": { [compactScreen]: { display: "block" } },
});
