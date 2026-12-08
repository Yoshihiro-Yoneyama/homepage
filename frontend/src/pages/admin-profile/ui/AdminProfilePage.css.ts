import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const page = style({ maxWidth: vars.width.article });

export const section = style({
  margin: `${vars.space.xlarge} 0 ${vars.space.large}`,
  padding: 0,
  border: 0,
});

export const legend = style({
  fontSize: "1.125rem",
  fontWeight: 700,
  marginBottom: vars.space.medium,
});

export const row = style({
  padding: vars.space.medium,
  marginBottom: vars.space.medium,
  border: `1px solid ${vars.color.line}`,
  borderRadius: "6px",
});

export const months = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(12rem, 1fr))",
  columnGap: vars.space.medium,
});

export const sectionError = style({ color: vars.color.heading, margin: `0 0 ${vars.space.medium}` });

export const actions = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "12px",
});

export const unsaved = style({ fontSize: "0.875rem", color: vars.color.muted });

export const status = style({ color: vars.color.muted });
