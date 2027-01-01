import { style } from "@vanilla-extract/css";
import { compactScreen, vars } from "@/shared/theme";
import { inset } from "./homeSection.css";

export const introduction = style({
  padding: `18px ${inset}`,
  borderBottom: `1px solid ${vars.color.accent}`,
  "@media": { [compactScreen]: { padding: `32px ${inset} 8px`, borderBottom: "none" } },
});

export const lead = style({
  margin: 0,
  fontSize: "1.0625rem",
  lineHeight: 1.8,
  wordBreak: "auto-phrase",
  "@media": { [compactScreen]: { fontSize: "1.25rem", lineHeight: 1.85 } },
});

export const body = style({
  display: "none",
  margin: "18px 0 0",
  lineHeight: 2,
  color: vars.color.drawing.roomText,
  "@media": { [compactScreen]: { display: "block" } },
});
