import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const notFound = style({
  position: "relative",
  minHeight: "360px",
  display: "grid",
  placeItems: "center",
  overflow: "hidden",
});

export const trace = style({
  position: "absolute",
  inset: 0,
  margin: 0,
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  lineHeight: 1.75,
  color: vars.color.trace,
  whiteSpace: "pre-wrap",
  overflow: "hidden",
  userSelect: "none",
});

export const message = style({
  position: "relative",
  textAlign: "center",
  padding: "32px 16px",
});

export const heading = style({
  margin: 0,
  fontSize: "clamp(1.5rem, 4vw, 2rem)",
  fontWeight: 900,
  lineHeight: 1.6,
  color: vars.color.heading,
});

export const text = style({ margin: "20px 0 16px" });

export const link = style({
  color: vars.color.accent,
  fontWeight: 700,
});
