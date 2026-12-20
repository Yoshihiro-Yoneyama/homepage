import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

const noteColor = `color-mix(in srgb, ${vars.color.text} 40%, ${vars.color.muted})`;

// The link to the source closes the page, after the details it backs up.
export const source = style({ margin: "32px 0 0" });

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
