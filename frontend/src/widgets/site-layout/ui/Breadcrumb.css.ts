import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const breadcrumb = style({
  width: "100%",
  maxWidth: vars.width.page,
  marginInline: "auto",
  padding: "12px clamp(16px, 5vw, 56px) 0",
});

export const list = style({
  display: "flex",
  flexWrap: "wrap",
  margin: 0,
  padding: 0,
  listStyle: "none",
  fontSize: "0.75rem",
  letterSpacing: "0.08em",
  color: vars.color.muted,
});

export const item = style({
  selectors: {
    "& + &::before": { content: '"›" / ""', marginInline: "0.6em" },
  },
});

export const link = style({
  color: vars.color.muted,
  textDecorationColor: vars.color.line,
  textUnderlineOffset: "3px",
});
