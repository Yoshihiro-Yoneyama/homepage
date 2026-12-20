import { keyframes, style } from "@vanilla-extract/css";
import { motionAllowed, vars } from "@/shared/theme";

const gridLine = `${vars.color.grid} 1px, transparent 1px`;

// Scaled content (the floor plan's zoom, a page entering) would otherwise widen the page for a moment.
export const site = style({
  minHeight: "100vh",
  overflow: "clip",
  backgroundImage: `linear-gradient(${gridLine}), linear-gradient(90deg, ${gridLine})`,
  backgroundSize: "20px 20px",
});

const enter = keyframes({ from: { opacity: 0, transform: "scale(1.12)" } });

export const main = style({
  maxWidth: vars.width.page,
  marginInline: "auto",
  padding: "8px clamp(16px, 5vw, 56px) 64px",
  "@media": { [motionAllowed]: { animation: `${enter} 0.7s cubic-bezier(0.16, 1, 0.3, 1)` } },
});
