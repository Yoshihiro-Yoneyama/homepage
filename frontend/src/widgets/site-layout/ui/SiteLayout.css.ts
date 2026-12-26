import { keyframes, style } from "@vanilla-extract/css";
import { motionAllowed, vars } from "@/shared/theme";

const gridLine = `${vars.color.grid} 1px, transparent 1px`;

export const site = style({
  display: "flex",
  flexDirection: "column",
  minHeight: "100vh",
  overflow: "clip",
  backgroundImage: `linear-gradient(${gridLine}), linear-gradient(90deg, ${gridLine})`,
  backgroundSize: "20px 20px",
});

const enter = keyframes({ from: { opacity: 0, transform: "scale(1.12)" } });

export const main = style({
  flexGrow: 1,
  width: "100%",
  maxWidth: vars.width.page,
  marginInline: "auto",
  padding: "8px clamp(16px, 5vw, 56px) 64px",
  "@media": { [motionAllowed]: { animation: `${enter} 0.7s cubic-bezier(0.16, 1, 0.3, 1)` } },
});
