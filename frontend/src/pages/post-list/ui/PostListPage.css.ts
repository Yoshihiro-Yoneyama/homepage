import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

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

export const status = style({ color: vars.color.muted });
