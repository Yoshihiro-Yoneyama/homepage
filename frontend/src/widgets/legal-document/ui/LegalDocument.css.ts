import { style } from "@vanilla-extract/css";
import { compactScreen, vars } from "@/shared/theme";

const noteColor = `color-mix(in srgb, ${vars.color.text} 60%, ${vars.color.muted})`;

export const languages = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "0 24px",
  margin: "-12px 0 28px",
});

export const link = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "44px",
  color: vars.color.accent,
  textUnderlineOffset: "4px",
  overflowWrap: "anywhere",
});

export const versions = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(26rem, 100%), 1fr))",
  gap: "56px 64px",
});

export const version = style({
  minWidth: 0,
  fontSize: "0.9375rem",
  color: noteColor,
  scrollMarginTop: vars.space.medium,
  overflowWrap: "anywhere",
});

export const versionName = style({
  margin: 0,
  paddingBottom: "8px",
  borderBottom: `1px solid ${vars.color.accent}`,
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  letterSpacing: "0.12em",
  color: vars.color.accent,
});

export const heading = style({
  margin: "32px 0 8px",
  fontSize: "1.0625rem",
  fontWeight: 700,
  lineHeight: 1.5,
  color: vars.color.text,
});

export const paragraph = style({ margin: "0 0 12px" });

export const facts = style({ margin: "0 0 12px" });

export const fact = style({
  display: "grid",
  gridTemplateColumns: "9rem minmax(0, 1fr)",
  columnGap: vars.space.medium,
  padding: "10px 0",
  borderBottom: `1px dashed ${vars.color.line}`,
  "@media": { [compactScreen]: { gridTemplateColumns: "minmax(0, 1fr)" } },
});

export const factLabel = style({ fontSize: "0.8125rem", color: vars.color.muted });

export const factValue = style({ margin: 0, whiteSpace: "pre-line" });

export const links = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "0 24px",
  margin: 0,
  padding: 0,
  listStyle: "none",
});
