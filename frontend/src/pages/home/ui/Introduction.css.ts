import { style } from "@vanilla-extract/css";
import { compactScreen, vars } from "@/shared/theme";
import { inset } from "./homeSection.css";

export const introduction = style({
  display: "none",
  padding: `36px ${inset} 12px`,
  "@media": { [compactScreen]: { display: "block" } },
});

export const lead = style({
  margin: "0 0 20px",
  fontSize: "1.5rem",
  lineHeight: 1.75,
  letterSpacing: "0.04em",
  color: vars.color.text,
  wordBreak: "auto-phrase",
});

export const body = style({
  margin: 0,
  lineHeight: 2,
  color: vars.color.drawing.roomText,
});
