import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const breadcrumb = style({
  width: "100%",
  maxWidth: vars.width.page,
  marginInline: "auto",
  padding: "0 clamp(16px, 5vw, 56px)",
});

export const list = style({
  display: "flex",
  flexWrap: "wrap",
  margin: 0,
  padding: 0,
  listStyle: "none",
  fontSize: "0.875rem",
  color: vars.color.muted,
});

export const item = style({
  display: "flex",
  alignItems: "center",
  minHeight: "44px",
  selectors: {
    "& + &::before": { content: '"›" / ""', marginInline: "0.6em" },
  },
});

export const link = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "44px",
  color: vars.color.muted,
  textDecorationColor: vars.color.line,
  textUnderlineOffset: "3px",
});
