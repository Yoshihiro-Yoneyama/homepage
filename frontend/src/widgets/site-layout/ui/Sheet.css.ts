import { style, styleVariants } from "@vanilla-extract/css";
import { narrowScreen, vars } from "@/shared/theme";

const frameLine = `1px solid ${vars.color.accent}`;

export const sheet = style({
  border: frameLine,
  backgroundColor: `color-mix(in srgb, ${vars.color.background} 85%, transparent)`,
});

export const bar = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "0 8px",
  borderBottom: frameLine,
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  letterSpacing: "0.1em",
  "@media": { [narrowScreen]: { flexDirection: "column", alignItems: "stretch" } },
});

export const lead = style({
  display: "flex",
  alignItems: "center",
  minHeight: "44px",
  borderRight: frameLine,
  "@media": { [narrowScreen]: { borderRight: "none", borderBottom: frameLine } },
});

export const back = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "0.5em",
  alignSelf: "stretch",
  padding: "0 20px",
  color: vars.color.heading,
  textDecoration: "none",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
});

export const label = style({
  padding: "12px 20px",
  color: vars.color.muted,
  overflowWrap: "anywhere",
});

const bodyBase = style({ padding: "40px clamp(20px, 4vw, 48px) 48px" });

export const body = styleVariants({
  wide: [bodyBase],
  reading: [bodyBase, { boxSizing: "content-box", maxWidth: "46em", marginInline: "auto" }],
});

export const title = style({
  margin: "0 0 28px",
  fontFamily: vars.font.body,
  fontSize: "clamp(1.625rem, 5vw, 2.125rem)",
  fontWeight: 400,
  lineHeight: 1.5,
  letterSpacing: "0.04em",
  color: vars.color.text,
  textWrap: "balance",
  wordBreak: "auto-phrase",
});
