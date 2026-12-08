import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const header = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "12px 28px",
  maxWidth: vars.width.page,
  marginInline: "auto",
  padding: "24px clamp(16px, 5vw, 56px)",
  borderBottom: `1px solid ${vars.color.line}`,
});

export const siteName = style({
  fontFamily: vars.font.code,
  fontWeight: 700,
  fontSize: "1.125rem",
  color: vars.color.heading,
  textDecoration: "none",
});

export const nav = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "20px",
  flexGrow: 1,
  fontSize: "0.9375rem",
});

export const navLink = style({
  color: vars.color.text,
  textDecoration: "none",
  paddingBlock: "2px",
  selectors: { '&[aria-current="page"]': { borderBottom: `2px solid ${vars.color.accent}` } },
});

export const main = style({
  maxWidth: vars.width.page,
  marginInline: "auto",
  padding: "32px clamp(16px, 5vw, 56px) 64px",
});
