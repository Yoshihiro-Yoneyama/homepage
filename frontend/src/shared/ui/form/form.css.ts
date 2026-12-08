import { style, styleVariants } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const field = style({
  display: "grid",
  gap: "6px",
  marginBottom: vars.space.large,
});

export const label = style({
  fontWeight: 700,
  fontSize: "0.9375rem",
});

export const hint = style({
  margin: 0,
  fontSize: "0.8125rem",
  color: vars.color.muted,
});

export const error = style({
  margin: 0,
  fontSize: "0.875rem",
  color: vars.color.heading,
});

const control = style({
  width: "100%",
  fontFamily: vars.font.body,
  fontSize: "1rem",
  color: vars.color.text,
  backgroundColor: vars.color.raised,
  border: `1px solid ${vars.color.line}`,
  borderRadius: "6px",
  padding: "10px 12px",
  ":focus-visible": { outline: `3px solid ${vars.color.heading}`, outlineOffset: "1px" },
  selectors: { '&[aria-invalid="true"]': { borderColor: vars.color.heading } },
});

export const input = style([control]);

export const textArea = style([
  control,
  { fontFamily: vars.font.code, fontSize: "0.9375rem", lineHeight: 1.7, minHeight: "6rem", resize: "vertical" },
]);

const buttonBase = style({
  fontFamily: vars.font.body,
  fontSize: "0.9375rem",
  fontWeight: 700,
  border: 0,
  borderRadius: "6px",
  padding: "10px 20px",
  cursor: "pointer",
  ":disabled": { opacity: 0.55, cursor: "not-allowed" },
});

export const button = styleVariants({
  primary: [buttonBase, { color: vars.color.background, backgroundColor: vars.color.accent }],
  secondary: [
    buttonBase,
    { color: vars.color.text, backgroundColor: "transparent", border: `1px solid ${vars.color.line}` },
  ],
  danger: [
    buttonBase,
    { color: vars.color.heading, backgroundColor: "transparent", border: `1px solid ${vars.color.heading}` },
  ],
});

export const notice = styleVariants({
  info: {
    margin: `0 0 ${vars.space.medium}`,
    padding: "12px 16px",
    borderRadius: "6px",
    backgroundColor: vars.color.raised,
  },
  error: {
    margin: `0 0 ${vars.space.medium}`,
    padding: "12px 16px",
    borderRadius: "6px",
    backgroundColor: vars.color.raised,
    borderLeft: `3px solid ${vars.color.heading}`,
  },
});
