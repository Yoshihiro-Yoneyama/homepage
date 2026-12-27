import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const footer = style({ borderTop: `1px solid ${vars.color.line}` });

export const inner = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "0 28px",
  maxWidth: vars.width.page,
  marginInline: "auto",
  padding: "8px clamp(16px, 5vw, 56px)",
  fontSize: "0.8125rem",
});

export const nav = style({
  display: "flex",
  flexWrap: "wrap",
  columnGap: "28px",
});

export const link = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "0.75em",
  minHeight: "44px",
  color: vars.color.muted,
  textDecoration: "none",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
  selectors: { '&[aria-current="page"]': { color: vars.color.text } },
});

export const copyright = style({
  margin: 0,
  paddingBlock: "12px",
  color: vars.color.muted,
});
