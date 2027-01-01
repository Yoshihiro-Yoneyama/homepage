import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

const noteColor = `color-mix(in srgb, ${vars.color.text} 40%, ${vars.color.muted})`;
const dashed = `1px dashed ${vars.color.line}`;

export const bio = style({ maxWidth: "47em", marginBottom: "56px" });

globalStyle(`${bio} > div`, { fontSize: "1.125rem", lineHeight: 2.1 });
globalStyle(`${bio} > div > p:first-child`, { fontSize: "1.25rem" });

export const details = style({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "44px",
  paddingTop: "36px",
  borderTop: `1px solid ${vars.color.line}`,
});

export const heading = style({
  margin: "0 0 12px",
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  fontWeight: 400,
  letterSpacing: "0.12em",
  color: vars.color.accent,
});

export const career = style({
  margin: 0,
  padding: 0,
  listStyle: "none",
  borderLeft: `1px solid ${vars.color.accent}`,
});

export const careerEntry = style({
  position: "relative",
  padding: "0 0 24px 24px",
  "::before": {
    content: '""',
    position: "absolute",
    left: "-5px",
    top: "9px",
    width: "9px",
    height: "9px",
    backgroundColor: vars.color.heading,
  },
});

export const period = style({
  display: "block",
  fontFamily: vars.font.code,
  fontVariantNumeric: "tabular-nums",
  fontSize: "0.75rem",
  color: vars.color.muted,
});

export const organization = style({
  margin: 0,
  fontSize: "1.0625rem",
  fontWeight: 700,
});

export const note = style({ margin: 0, fontSize: "0.875rem", color: noteColor });

export const description = style([note, { marginTop: "4px", whiteSpace: "pre-line" }]);

export const stack = style({
  margin: 0,
  borderTop: `1px solid ${vars.color.accent}`,
  fontSize: "0.875rem",
});

export const stackRow = style({
  display: "grid",
  gridTemplateColumns: "7rem minmax(0, 1fr)",
  borderBottom: dashed,
});

export const stackLabel = style({
  padding: "12px 0",
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  letterSpacing: "0.1em",
  color: vars.color.muted,
});

export const stackValue = style({ margin: 0, padding: "12px 0", fontFamily: vars.font.code });

export const linkList = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "8px 24px",
  margin: 0,
  padding: 0,
  listStyle: "none",
});

export const link = style({
  color: vars.color.accent,
  textUnderlineOffset: "4px",
});

export const status = style({ margin: "0 0 40px", color: vars.color.muted });
