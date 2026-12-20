import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

const noteColor = `color-mix(in srgb, ${vars.color.text} 40%, ${vars.color.muted})`;

// WHAT, WHERE, HOW and the source link share one ruled strip. Each cell draws a line on its right and bottom,
// and the strip clips the ones that fall on its own border, so the lines stay between cells however they wrap.
export const strip = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(220px, 100%), 1fr))",
  margin: "0 0 32px",
  border: `1px solid ${vars.color.line}`,
  overflow: "hidden",
});

// The cells of the list take part in the strip's grid.
export const facts = style({ display: "contents" });

export const cell = style({
  padding: "16px 20px",
  boxShadow: `1px 0 0 ${vars.color.line}, 0 1px 0 ${vars.color.line}`,
});

export const factLabel = style({
  fontFamily: vars.font.code,
  fontSize: "0.6875rem",
  letterSpacing: "0.14em",
  color: vars.color.accent,
});

export const factValue = style({ margin: "4px 0 0", color: vars.color.text });

export const linkCell = style({ display: "flex", alignItems: "center" });

export const sourceLink = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "44px",
  padding: "0 18px",
  backgroundColor: vars.color.heading,
  color: vars.color.background,
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  letterSpacing: "0.08em",
  textDecoration: "none",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
});

export const details = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))",
  marginTop: "32px",
  borderTop: `1px solid ${vars.color.accent}`,
});

export const detail = style({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  padding: "24px 20px 0 0",
});

export const detailLabel = style({
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  letterSpacing: "0.12em",
  color: vars.color.accent,
});

export const detailTitle = style({ margin: 0, fontSize: "1.125rem", fontWeight: 500, color: vars.color.text });

export const detailBody = style({ margin: 0, fontSize: "0.875rem", color: noteColor });
