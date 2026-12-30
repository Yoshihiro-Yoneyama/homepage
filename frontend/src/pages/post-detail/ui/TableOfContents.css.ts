import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const contents = style({
  paddingLeft: "16px",
  borderLeft: `1px solid ${vars.color.line}`,
  fontSize: "0.875rem",
  lineHeight: 1.6,
});

export const label = style({
  margin: "0 0 4px",
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  color: vars.color.muted,
});

export const list = style({ margin: 0, padding: 0, listStyle: "none" });

export const nested = style({ paddingLeft: "1em" });

export const link = style({
  display: "block",
  padding: "7px 0",
  color: vars.color.muted,
  textDecoration: "none",
  wordBreak: "auto-phrase",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
  ":focus-visible": { outlineOffset: "-3px" },
  selectors: { "&[aria-current]": { color: vars.color.heading } },
});
