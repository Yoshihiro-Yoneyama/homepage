import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const main = style({
  maxWidth: vars.width.page,
  marginInline: "auto",
  padding: "8px clamp(16px, 5vw, 56px) 64px",
});
