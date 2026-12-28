import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const tabs = style({
  display: "flex",
  gap: "8px",
  marginBottom: "8px",
});

export const preview = style({
  minHeight: "24rem",
  padding: "16px 20px",
  marginBottom: vars.space.large,
  border: `1px solid ${vars.color.line}`,
  borderRadius: "6px",
});

export const actions = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "12px",
});

export const unsaved = style({ fontSize: "0.875rem", color: vars.color.muted });

export const unsavedText = style({ margin: "0 0 8px" });

export const unsavedActions = style({ display: "flex", flexWrap: "wrap", gap: "8px" });

export const fileInput = style({ display: "none" });
