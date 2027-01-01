import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";
import { inset } from "./homeSection.css";

export const tagline = style({
  margin: 0,
  padding: `18px ${inset}`,
  borderBottom: `1px solid ${vars.color.accent}`,
  color: vars.color.text,
});
