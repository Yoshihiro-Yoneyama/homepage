import { style } from "@vanilla-extract/css";
import { narrowScreen, vars } from "@/shared/theme";

const columnTemplate = "minmax(0, 9rem) minmax(0, 1fr) 6.5rem minmax(0, 7rem)";

const chipBase = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "36px",
  padding: "0 14px",
  border: `1px solid ${vars.color.line}`,
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  color: vars.color.accent,
  textDecoration: "none",
  ":hover": { borderColor: vars.color.accent },
});

export const chips = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "8px",
  margin: "-8px 0 24px",
  padding: 0,
  listStyle: "none",
});

export const chip = style([chipBase]);

export const chipCurrent = style([
  chipBase,
  { borderColor: vars.color.accent, backgroundColor: vars.color.accent, color: vars.color.background },
]);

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
  gridTemplateAreas: '"slug title date tags"',
  alignItems: "baseline",
  gap: "12px",
  padding: "18px 0",
  borderBottom: `1px solid ${vars.color.line}`,
  ":hover": { backgroundColor: `color-mix(in srgb, ${vars.color.accent} 8%, transparent)` },
  "@media": {
    [narrowScreen]: {
      gridTemplateColumns: "auto minmax(0, 1fr)",
      gridTemplateAreas: '"slug slug" "title title" "date tags"',
      gap: "6px 16px",
    },
  },
});

const code = { fontFamily: vars.font.code, overflowWrap: "anywhere" } as const;

export const slug = style({ ...code, gridArea: "slug", fontSize: "0.75rem", color: vars.color.accent });

// The title link's ::after covers the whole row, so the row is one link named by the post's title.
export const title = style({
  gridArea: "title",
  fontSize: "1.125rem",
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

export const date = style({
  ...code,
  gridArea: "date",
  fontSize: "0.8125rem",
  fontVariantNumeric: "tabular-nums",
  color: vars.color.muted,
});

export const tags = style({ ...code, gridArea: "tags", fontSize: "0.8125rem", color: vars.color.accent });

export const more = style({
  marginTop: "28px",
  fontFamily: vars.font.body,
  fontSize: "0.9375rem",
  fontWeight: 700,
  color: vars.color.background,
  backgroundColor: vars.color.accent,
  border: 0,
  padding: "10px 22px",
  cursor: "pointer",
  ":disabled": { opacity: 0.6, cursor: "progress" },
});

export const status = style({ color: vars.color.muted });
