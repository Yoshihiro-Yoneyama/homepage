import { style } from "@vanilla-extract/css";
import { narrowScreen, vars } from "@/shared/theme";

const columnTemplate = "7rem minmax(0, 1fr) minmax(0, 8rem)";

const inset = "clamp(20px, 4vw, 48px)";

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

export const heading = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "4px 14px",
  margin: 0,
  fontFamily: vars.font.body,
  fontSize: "1.375rem",
  fontWeight: 400,
  letterSpacing: "0.04em",
  color: vars.color.text,
});

export const plate = style({
  fontFamily: vars.font.code,
  fontSize: "0.6875rem",
  letterSpacing: "0.14em",
  color: vars.color.accent,
});

export const all = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "0.5em",
  minHeight: "44px",
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  color: vars.color.accent,
  textDecoration: "none",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
});

export const columns = style({
  display: "grid",
  gridTemplateColumns: columnTemplate,
  gap: "12px",
  padding: "10px 0",
  borderBottom: `1px solid ${vars.color.text}`,
  fontFamily: vars.font.code,
  fontSize: "0.6875rem",
  letterSpacing: "0.14em",
  color: vars.color.muted,
  "@media": { [narrowScreen]: { display: "none" } },
});

export const rows = style({
  listStyle: "none",
  margin: 0,
  padding: 0,
  "@media": { [narrowScreen]: { borderTop: `1px solid ${vars.color.text}` } },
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

const code = { fontFamily: vars.font.code, overflowWrap: "anywhere" } as const;

export const date = style({
  ...code,
  gridArea: "date",
  fontSize: "0.8125rem",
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

export const tags = style({ ...code, gridArea: "tags", fontSize: "0.75rem", color: vars.color.accent });

export const status = style({ margin: 0, color: vars.color.muted });
