import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

const noteColor = `color-mix(in srgb, ${vars.color.text} 40%, ${vars.color.muted})`;

export const column = style({
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  maxWidth: "46em",
  fontSize: "0.9375rem",
  color: noteColor,
});

export const lead = style({ margin: 0 });

export const links = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "0 24px",
  margin: 0,
  padding: 0,
  listStyle: "none",
});

export const link = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "0.5em",
  minHeight: "44px",
  color: vars.color.accent,
  textUnderlineOffset: "4px",
});

export const status = style({ margin: 0, color: vars.color.muted });
