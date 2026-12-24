import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const work = style({ padding: "36px 0 44px", borderTop: `1px solid ${vars.color.text}` });

export const title = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "4px 18px",
  margin: "0 0 20px",
  fontSize: "1.625rem",
  fontWeight: 400,
  lineHeight: 1.5,
  letterSpacing: "0.02em",
  color: vars.color.text,
});

export const number = style({
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  letterSpacing: "0.14em",
  color: vars.color.accent,
});

export const columns = style({ display: "flex", flexWrap: "wrap", gap: "28px 64px", marginBottom: "36px" });

export const column = style({ flex: "1 1 min(400px, 100%)", minWidth: 0 });

export const lead = style({ margin: "0 0 22px", fontSize: "1.0625rem", lineHeight: 1.9 });

export const source = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "0.5em",
  minHeight: "44px",
  marginTop: "24px",
  padding: "0 20px",
  backgroundColor: vars.color.heading,
  color: vars.color.background,
  fontSize: "0.9375rem",
  fontWeight: 700,
  textDecoration: "none",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
});

export const label = style({
  margin: "0 0 12px",
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  fontWeight: 400,
  letterSpacing: "0.12em",
  color: vars.color.accent,
});

export const terms = style({ margin: 0, borderTop: `1px solid ${vars.color.accent}` });

export const term = style({
  display: "grid",
  gridTemplateColumns: "6.5rem minmax(0, 1fr)",
  gap: "0 12px",
  borderBottom: `1px dashed ${vars.color.line}`,
});

export const termLabel = style({ padding: "9px 0", fontSize: "0.875rem", color: vars.color.muted });

export const termValue = style({ margin: 0, padding: "9px 0", fontSize: "0.9375rem" });

export const details = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))",
  gap: "24px 36px",
});

export const detailTitle = style({ margin: "0 0 4px", fontSize: "1.125rem", fontWeight: 400, lineHeight: 1.6 });

export const detailBody = style({
  margin: 0,
  fontSize: "0.9375rem",
  lineHeight: 1.8,
  color: vars.color.drawing.roomText,
});
