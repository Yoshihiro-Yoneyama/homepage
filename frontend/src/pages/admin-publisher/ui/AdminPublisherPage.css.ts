import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const page = style({ maxWidth: vars.width.article });

export const actions = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "12px",
});

export const unsaved = style({ fontSize: "0.875rem", color: vars.color.muted });

export const status = style({ color: vars.color.muted });
