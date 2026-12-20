import { style } from "@vanilla-extract/css";
import { compactScreen, vars } from "@/shared/theme";

export const visuallyHidden = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
});

export const intro = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "12px 24px",
  margin: "8px 0 32px",
  padding: "16px 20px",
  border: `1px solid ${vars.color.line}`,
  backgroundColor: `color-mix(in srgb, ${vars.color.codeBackground} 60%, transparent)`,
});

export const tagline = style({
  margin: 0,
  fontFamily: vars.font.code,
  fontSize: "0.875rem",
  color: vars.color.muted,
});

export const actions = style({ display: "flex", flexWrap: "wrap", gap: "8px" });

const action = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "44px",
  padding: "0 18px",
  borderRadius: "6px",
  font: "inherit",
  fontWeight: 700,
});

export const primaryLink = style([
  action,
  { color: vars.color.background, backgroundColor: vars.color.heading, textDecoration: "none" },
]);

export const viewToggle = style([
  action,
  {
    border: `1px solid ${vars.color.accent}`,
    color: vars.color.accent,
    backgroundColor: "transparent",
    cursor: "pointer",
    "@media": { [compactScreen]: { display: "none" } },
  },
]);

export const roomList = style({
  margin: 0,
  padding: 0,
  listStyle: "none",
  borderTop: `1px solid ${vars.color.line}`,
});

export const room = style({
  display: "grid",
  gridTemplateColumns: "7rem 1fr",
  alignItems: "baseline",
  paddingBlock: "14px",
  borderBottom: `1px solid ${vars.color.line}`,
  color: vars.color.text,
  textDecoration: "none",
  ":hover": { backgroundColor: `color-mix(in srgb, ${vars.color.raised} 60%, transparent)` },
});

export const plate = style({
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  color: vars.color.accent,
});

export const compactOnly = style({
  display: "none",
  "@media": { [compactScreen]: { display: "block" } },
});
