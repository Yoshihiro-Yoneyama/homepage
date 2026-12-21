import { style } from "@vanilla-extract/css";
import { narrowScreen, vars } from "@/shared/theme";

export const header = style({
  borderBottom: `1px solid ${vars.color.line}`,
});

export const inner = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "8px 28px",
  maxWidth: vars.width.page,
  marginInline: "auto",
  padding: "16px clamp(16px, 5vw, 56px) 0",
});

export const siteName = style({
  fontFamily: vars.font.code,
  fontWeight: 700,
  fontSize: "1.125rem",
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: vars.color.heading,
  textDecoration: "none",
  paddingBottom: "12px",
});

export const nav = style({
  display: "flex",
  flexWrap: "wrap",
  columnGap: "20px",
  fontSize: "0.9375rem",
});

export const tab = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  minHeight: "44px",
  color: vars.color.muted,
  textDecoration: "none",
  borderBottom: "2px solid transparent",
  selectors: {
    '&[aria-current="page"]': { color: vars.color.text, borderBottomColor: vars.color.heading },
  },
});

export const room = style({
  fontSize: "0.75rem",
  color: vars.color.muted,
  "@media": { [narrowScreen]: { display: "none" } },
});
