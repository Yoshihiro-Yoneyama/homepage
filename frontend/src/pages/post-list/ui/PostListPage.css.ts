import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

const dateColumn = "7.5rem";
const columnGap = "28px";
const narrow = "screen and (max-width: 560px)";
const rail = `2px solid color-mix(in srgb, ${vars.color.accent} 55%, transparent)`;

export const visuallyHidden = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
});

export const filter = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "8px 20px",
  margin: "8px 0 32px",
});

export const filterHeading = style({
  margin: 0,
  fontSize: "1.125rem",
  fontWeight: 700,
});

export const filterTag = style({
  fontFamily: vars.font.code,
  color: vars.color.accent,
});

export const filterClear = style({
  fontSize: "0.875rem",
  color: vars.color.accent,
});

export const log = style({
  listStyle: "none",
  margin: 0,
  padding: 0,
});

export const entry = style({
  display: "grid",
  gridTemplateColumns: `${dateColumn} minmax(0, 1fr)`,
  columnGap,
  "@media": { [narrow]: { gridTemplateColumns: "minmax(0, 1fr)" } },
});

export const date = style({
  fontFamily: vars.font.code,
  fontVariantNumeric: "tabular-nums",
  fontSize: "0.8125rem",
  color: vars.color.muted,
  paddingTop: "5px",
  textAlign: "right",
  "@media": { [narrow]: { textAlign: "left", padding: "0 0 4px 28px", borderLeft: rail } },
});

export const body = style({
  position: "relative",
  padding: "0 0 34px 28px",
  borderLeft: rail,
  "::before": {
    content: '""',
    position: "absolute",
    left: "-7px",
    top: "9px",
    width: "12px",
    height: "12px",
    borderRadius: "50%",
    backgroundColor: vars.color.background,
    border: `2px solid ${vars.color.accent}`,
  },
});

globalStyle(`${entry}:first-child ${body}::before`, {
  backgroundColor: vars.color.heading,
  borderColor: vars.color.heading,
});

globalStyle(`${entry}:last-child ${body}`, { paddingBottom: "8px" });

export const title = style({
  display: "inline",
  fontSize: "1.1875rem",
  fontWeight: 700,
  lineHeight: 1.6,
  color: vars.color.text,
  textDecoration: "none",
  textWrap: "balance",
  wordBreak: "auto-phrase",
  ":hover": {
    textDecoration: "underline",
    textDecorationColor: vars.color.accent,
    textUnderlineOffset: "5px",
  },
});

export const tags = style({ marginTop: "8px" });

export const more = style({
  margin: `28px 0 0 calc(${dateColumn} + ${columnGap})`,
  fontFamily: vars.font.body,
  fontSize: "0.9375rem",
  fontWeight: 700,
  color: vars.color.background,
  backgroundColor: vars.color.accent,
  border: 0,
  borderRadius: "6px",
  padding: "10px 22px",
  cursor: "pointer",
  ":disabled": { opacity: 0.6, cursor: "progress" },
  "@media": { [narrow]: { marginLeft: 0 } },
});

export const status = style({ color: vars.color.muted });
