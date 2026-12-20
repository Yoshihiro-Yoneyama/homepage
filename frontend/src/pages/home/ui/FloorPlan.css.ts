import { globalStyle, keyframes, style } from "@vanilla-extract/css";
import { compactScreen, motionAllowed, vars } from "@/shared/theme";
import { planSize } from "../model/planSize";

const planColor = {
  axis: "#4c4c8c",
  furniture: "#6b6ca8",
  wall: "#e8e9f5",
  roomText: "#c9cae6",
} as const;

// Room text grows and shrinks with the drawing, so it stays inside the walls at every width.
// The sizes below are the ones it has when the plan is 1000px wide.
const textReferenceWidth = 1000;

function planText(px: number): string {
  return `${(px * 100) / textReferenceWidth}cqw`;
}

const drawWall = keyframes({ from: { strokeDashoffset: 1600 }, to: { strokeDashoffset: 0 } });

const blink = keyframes({ "50%": { opacity: 0.2 } });

// The page column (60rem) is too narrow for the plan's room text, so the plan breaks out of it
// up to its own 1200px, keeping the same side gutter as the page (SiteLayout's main).
const gutter = "clamp(16px, 5vw, 56px)";
const figureWidth = `min(${planSize.width}px, 100vw - 2 * ${gutter})`;

export const figure = style({
  width: figureWidth,
  marginBlock: 0,
  marginInline: `calc((100% - ${figureWidth}) / 2)`,
  "@media": { [compactScreen]: { display: "none" } },
});

export const plan = style({
  position: "relative",
  maxWidth: `${planSize.width}px`,
  marginInline: "auto",
  aspectRatio: `${planSize.width} / ${planSize.height}`,
  containerType: "inline-size",
});

// Set only when motion is allowed (FloorPlan checks motionAllowed before zooming), so it needs no media gate.
export const zooming = style({
  transform: "scale(2.6)",
  opacity: 0,
  transition: "transform 0.45s cubic-bezier(0.7, 0, 0.2, 1), opacity 0.45s ease",
});

export const legend = style({
  maxWidth: `${planSize.width}px`,
  margin: "12px auto 0",
  fontSize: "0.75rem",
  color: vars.color.muted,
});

export const drawing = style({
  position: "absolute",
  inset: 0,
  display: "block",
  width: "100%",
  height: "100%",
  fontFamily: vars.font.code,
});

export const axis = style({ stroke: planColor.axis, strokeDasharray: "12 4 2 4" });

export const annotation = style({ stroke: vars.color.muted });

globalStyle(`${annotation} text`, { fill: vars.color.muted, stroke: "none", fontSize: "12px", textAnchor: "middle" });

export const rug = style({ stroke: planColor.axis, strokeDasharray: "4 4" });

export const tatakiDot = style({ fill: planColor.furniture });

export const step = style({ stroke: vars.color.muted, strokeWidth: 2 });

export const furniture = style({ stroke: planColor.furniture });

export const lamp = style({ stroke: vars.color.heading });

export const led = style({
  fill: vars.color.accent,
  "@media": { [motionAllowed]: { animation: `${blink} 1.2s steps(1) infinite` } },
});

export const window = style({ stroke: vars.color.accent });

export const door = style({ stroke: vars.color.heading, strokeWidth: 2 });

export const doorSwing = style({ strokeWidth: 1, strokeDasharray: "3 3" });

const wall = style({
  stroke: planColor.wall,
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
  gap: planText(6),
  padding: `${planText(14)} ${planText(16)}`,
  fontFamily: vars.font.code,
  fontSize: planText(13),
  lineHeight: 1.6,
  color: vars.color.muted,
  textDecoration: "none",
});

export const linkedRoom = style({
  "@media": { [motionAllowed]: { transition: "background-color 0.3s ease" } },
  ":hover": { backgroundColor: `color-mix(in srgb, ${vars.color.accent} 10%, transparent)` },
  ":focus-visible": { outlineOffset: "-3px" },
});

export const plate = style({ fontSize: planText(11), letterSpacing: "0.14em", color: vars.color.accent });

export const title = style({
  fontFamily: vars.font.body,
  fontSize: planText(15),
  fontWeight: 700,
  color: vars.color.heading,
});

export const lead = style({ fontSize: planText(20), fontWeight: 700, color: vars.color.text });

export const body = style({ color: planColor.roomText });

export const hint = style({
  color: vars.color.accent,
  opacity: 0.75,
  selectors: {
    [`${linkedRoom}:hover &, ${linkedRoom}:focus-visible &`]: { opacity: 1, textDecoration: "underline" },
  },
});
