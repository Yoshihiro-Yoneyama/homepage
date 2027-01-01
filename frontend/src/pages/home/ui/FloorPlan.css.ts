import { globalStyle, keyframes, style, styleVariants } from "@vanilla-extract/css";
import { compactScreen, motionAllowed, vars } from "@/shared/theme";
import { planSize } from "../model/planSize";
import { zoomTransitionMs } from "../model/zoom";
import { inset } from "./homeSection.css";

const planWidthForTextSizes = 1000;

function scaledWithPlan(px: number): string {
  return `${(px * 100) / planWidthForTextSizes}cqw`;
}

const drawWall = keyframes({ from: { strokeDashoffset: 1600 }, to: { strokeDashoffset: 0 } });

export const figure = style({
  margin: 0,
  paddingTop: "16px",
  "@media": { [compactScreen]: { display: "none" } },
});

export const plan = style({
  position: "relative",
  maxWidth: `${planSize.width}px`,
  marginInline: "auto",
  aspectRatio: `${planSize.width} / ${planSize.height}`,
  containerType: "inline-size",
});

export const zooming = style({
  transform: "scale(2.6)",
  opacity: 0,
  transition: `transform ${zoomTransitionMs}ms cubic-bezier(0.7, 0, 0.2, 1), opacity ${zoomTransitionMs}ms ease`,
});

export const guide = style({
  margin: "4px 0 12px",
  paddingInline: inset,
  color: vars.color.drawing.roomText,
});

export const drawing = style({
  position: "absolute",
  inset: 0,
  display: "block",
  width: "100%",
  height: "100%",
  fontFamily: vars.font.code,
});

export const axis = style({ stroke: vars.color.drawing.axis, strokeDasharray: "12 4 2 4" });

export const annotation = style({ stroke: vars.color.muted });

globalStyle(`${annotation} text`, { fill: vars.color.muted, stroke: "none", fontSize: "12px", textAnchor: "middle" });

export const rug = style({ stroke: vars.color.drawing.axis, strokeDasharray: "4 4" });

export const tatakiDot = style({ fill: vars.color.drawing.furniture });

export const step = style({ stroke: vars.color.muted, strokeWidth: 2 });

export const furniture = style({ stroke: vars.color.drawing.furniture });

export const fullShelf = style({ fill: vars.color.accent });

export const book = styleVariants(vars.color.book, (fill) => ({ fill }));

export const drawingOnTable = style({ stroke: vars.color.muted });

export const lamp = style({ stroke: vars.color.heading });

export const letter = style({ stroke: vars.color.accent, strokeWidth: 1.5 });

export const window = style({ stroke: vars.color.accent });

export const door = style({ stroke: vars.color.heading, strokeWidth: 2 });

export const doorSwing = style({ strokeWidth: 1, strokeDasharray: "3 3" });

const wall = style({
  stroke: vars.color.drawing.wall,
  strokeLinecap: "square",
  "@media": {
    [motionAllowed]: { strokeDasharray: 1600, animation: `${drawWall} 2.6s cubic-bezier(0.6, 0, 0.2, 1)` },
  },
});

export const outerWall = style([wall, { strokeWidth: 10 }]);

export const innerWall = style([wall, { strokeWidth: 6 }]);

export const room = style({
  position: "absolute",
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: scaledWithPlan(6),
  padding: `${scaledWithPlan(14)} ${scaledWithPlan(16)}`,
  fontFamily: vars.font.code,
  fontSize: scaledWithPlan(13),
  lineHeight: 1.6,
  color: vars.color.muted,
  textDecoration: "none",
  "@media": { [motionAllowed]: { transition: "background-color 0.3s ease" } },
  ":hover": { backgroundColor: `color-mix(in srgb, ${vars.color.accent} 10%, transparent)` },
  ":focus-visible": { outlineOffset: "-3px" },
});

export const plate = style({ fontSize: scaledWithPlan(11), letterSpacing: "0.14em", color: vars.color.accent });

export const title = style({
  fontFamily: vars.font.body,
  fontSize: scaledWithPlan(15),
  fontWeight: 700,
  color: vars.color.heading,
});

export const body = style({ color: vars.color.drawing.roomText, whiteSpace: "nowrap" });

export const hint = style({
  color: vars.color.accent,
  opacity: 0.75,
  selectors: {
    [`${room}:hover &, ${room}:focus-visible &`]: { opacity: 1, textDecoration: "underline" },
  },
});
