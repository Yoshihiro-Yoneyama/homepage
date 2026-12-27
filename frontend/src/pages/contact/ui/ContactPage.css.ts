import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

const noteColor = `color-mix(in srgb, ${vars.color.text} 40%, ${vars.color.muted})`;

export const column = style({
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  maxWidth: "46em",
  fontSize: "0.9375rem",
  color: noteColor,
});

export const paragraph = style({ margin: 0 });

export const link = style({
  color: vars.color.accent,
  textUnderlineOffset: "4px",
});

export const mail = style([
  link,
  {
    display: "inline-flex",
    alignItems: "center",
    minHeight: "44px",
    fontSize: "1.0625rem",
    overflowWrap: "anywhere",
  },
]);

export const status = style({ margin: 0, color: vars.color.muted });
