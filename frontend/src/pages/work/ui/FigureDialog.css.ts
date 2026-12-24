import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const dialog = style({
  flexDirection: "column",
  boxSizing: "border-box",
  width: "100%",
  height: "100%",
  maxWidth: "none",
  maxHeight: "none",
  margin: 0,
  padding: 0,
  border: 0,
  backgroundColor: vars.color.background,
  color: vars.color.text,
  selectors: { "&[open]": { display: "flex" } },
});

export const bar = style({
  flex: "none",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "8px",
  padding: "10px 12px",
  borderBottom: `1px solid ${vars.color.accent}`,
});

export const zoomButtons = style({ display: "flex", gap: "8px" });

export const zoomButton = style({
  minWidth: "48px",
  minHeight: "48px",
  border: `1px solid ${vars.color.accent}`,
  backgroundColor: vars.color.background,
  color: vars.color.accent,
  fontFamily: vars.font.body,
  fontSize: "1.25rem",
  cursor: "pointer",
});

export const close = style({
  minHeight: "48px",
  padding: "0 18px",
  border: 0,
  backgroundColor: vars.color.heading,
  color: vars.color.background,
  fontFamily: vars.font.body,
  fontSize: "0.9375rem",
  fontWeight: 700,
  cursor: "pointer",
});

export const frame = style({ flex: 1, minHeight: 0, overflow: "auto", overscrollBehavior: "contain" });

export const figure = style({
  display: "block",
  padding: 0,
  border: 0,
  backgroundColor: "transparent",
  cursor: "zoom-in",
  ":focus-visible": { outlineOffset: "-3px" },
});

export const enlarged = style({ cursor: "zoom-out" });

export const image = style({ display: "block", width: "100%", height: "auto" });

export const hint = style({
  flex: "none",
  margin: 0,
  padding: "10px 16px",
  borderTop: `1px solid ${vars.color.line}`,
  fontSize: "0.8125rem",
  color: vars.color.muted,
});
