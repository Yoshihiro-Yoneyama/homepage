import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const page = style({
  maxWidth: "48rem",
  margin: "0 auto",
  padding: vars.space.large,
});
