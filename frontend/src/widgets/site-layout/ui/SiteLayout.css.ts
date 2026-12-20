import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

const gridLine = `${vars.color.grid} 1px, transparent 1px`;

export const site = style({
  minHeight: "100vh",
  backgroundImage: `linear-gradient(${gridLine}), linear-gradient(90deg, ${gridLine})`,
  backgroundSize: "20px 20px",
});

export const main = style({
  maxWidth: vars.width.page,
  marginInline: "auto",
  padding: "8px clamp(16px, 5vw, 56px) 64px",
});
