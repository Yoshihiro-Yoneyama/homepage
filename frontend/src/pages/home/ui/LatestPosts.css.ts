import { style } from "@vanilla-extract/css";
import { narrowScreen, vars } from "@/shared/theme";
import { inset } from "./homeSection.css";

const columnTemplate = "7rem minmax(0, 1fr) minmax(0, 8rem)";

export const latest = style({
  marginTop: "28px",
  padding: `28px ${inset} 40px`,
  borderTop: `1px solid ${vars.color.accent}`,
});

export const head = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "4px 24px",
  marginBottom: "12px",
});

export const all = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "0.5em",
  minHeight: "44px",
  fontSize: "0.9375rem",
  color: vars.color.accent,
  textDecoration: "none",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
});

export const rows = style({
  listStyle: "none",
  margin: 0,
  padding: 0,
  borderTop: `1px solid ${vars.color.text}`,
});

export const row = style({
  position: "relative",
  display: "grid",
  gridTemplateColumns: columnTemplate,
  gridTemplateAreas: '"date title tags"',
  alignItems: "baseline",
  gap: "12px",
  padding: "16px 0",
  borderBottom: `1px solid ${vars.color.line}`,
  ":hover": { backgroundColor: `color-mix(in srgb, ${vars.color.accent} 8%, transparent)` },
  "@media": {
    [narrowScreen]: {
      gridTemplateColumns: "auto minmax(0, 1fr)",
      gridTemplateAreas: '"date tags" "title title"',
      gap: "4px 16px",
    },
  },
});

export const date = style({
  gridArea: "date",
  fontSize: "0.875rem",
  fontVariantNumeric: "tabular-nums",
  color: vars.color.muted,
});

export const title = style({
  gridArea: "title",
  fontSize: "1rem",
  lineHeight: 1.6,
  color: vars.color.text,
  textDecoration: "none",
  textWrap: "balance",
  wordBreak: "auto-phrase",
  "::after": { content: '""', position: "absolute", inset: 0 },
  selectors: {
    "&:focus-visible": { outline: "none" },
    "&:focus-visible::after": { outline: `3px solid ${vars.color.heading}`, outlineOffset: "-3px" },
  },
});

export const tags = style({
  gridArea: "tags",
  fontSize: "0.875rem",
  overflowWrap: "anywhere",
  color: vars.color.accent,
});

export const status = style({ margin: 0, color: vars.color.muted });
