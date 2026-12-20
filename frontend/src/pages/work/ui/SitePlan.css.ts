import { globalStyle, keyframes, style } from "@vanilla-extract/css";
import { compactScreen, motionAllowed, vars } from "@/shared/theme";
import { sitePlanSize } from "../model/sitePlan";

// Colours used only by the drawing, as in the home page's floor plan.
const drawingColor = {
  axis: "#4c4c8c",
  furniture: "#6b6ca8",
  wall: "#e8e9f5",
} as const;

const drawWall = keyframes({ from: { strokeDashoffset: 1600 }, to: { strokeDashoffset: 0 } });

// Below this width the drawing's own text (11 to 16 units in a 1000-unit drawing) gets too small to read,
// so on narrow screens the drawing keeps this width and the figure scrolls sideways instead.
const narrowestReadableWidth = "880px";

export const figure = style({
  margin: 0,
  "@media": {
    [compactScreen]: {
      overflowX: "auto",
      // A scroller clips vertically too, so leave room for the tips of the markers near the top edge.
      paddingTop: "24px",
    },
  },
});

export const plan = style({
  position: "relative",
  maxWidth: `${sitePlanSize.width}px`,
  marginInline: "auto",
  aspectRatio: `${sitePlanSize.width} / ${sitePlanSize.height}`,
  containerType: "inline-size",
  "@media": { [compactScreen]: { minWidth: narrowestReadableWidth } },
});

export const drawing = style({
  display: "block",
  width: "100%",
  height: "100%",
  fontFamily: vars.font.code,
});

export const axis = style({ stroke: drawingColor.axis, strokeDasharray: "12 4 2 4" });

export const annotation = style({ stroke: vars.color.muted });

globalStyle(`${annotation} text`, { fill: vars.color.muted, stroke: "none", fontSize: "11px", textAnchor: "middle" });

export const furniture = style({ stroke: drawingColor.furniture });

export const window = style({ stroke: vars.color.accent });

export const door = style({ stroke: vars.color.heading, strokeWidth: 2 });

export const doorSwing = style({ strokeWidth: 1, strokeDasharray: "3 3" });

const wall = style({
  stroke: drawingColor.wall,
  strokeLinecap: "square",
  "@media": {
    [motionAllowed]: { strokeDasharray: 1600, animation: `${drawWall} 2.6s cubic-bezier(0.6, 0, 0.2, 1)` },
  },
});

export const outerWall = style([wall, { strokeWidth: 8 }]);

export const innerWall = style([wall, { strokeWidth: 5 }]);

export const boundary = style({ stroke: vars.color.heading, strokeDasharray: "6 6" });

globalStyle(`${boundary} text`, { fill: vars.color.heading, stroke: "none", fontSize: "11px", textAnchor: "end" });

export const roomTag = style({ fill: vars.color.accent, fontSize: "11px", letterSpacing: "1.5px" });

export const roomName = style({ fill: vars.color.text, fontSize: "16px" });

export const roomNote = style({ fill: vars.color.muted, fontSize: "12px", fontFamily: vars.font.body });

export const arrival = style({ stroke: vars.color.heading, strokeWidth: 2 });

// The list covers the drawing so markers can sit on it, but lets presses through to the drawing.
export const markers = style({
  position: "absolute",
  inset: 0,
  margin: 0,
  padding: 0,
  listStyle: "none",
  pointerEvents: "none",
});

export const markerItem = style({
  position: "absolute",
  width: "24px",
  height: "24px",
  transform: "translate(-50%, -50%)",
  pointerEvents: "auto",
});

export const marker = style({
  display: "block",
  width: "100%",
  height: "100%",
  padding: 0,
  border: 0,
  borderRadius: "50%",
  backgroundColor: vars.color.heading,
  color: vars.color.background,
  fontFamily: vars.font.code,
  fontSize: "11px",
  fontWeight: 700,
  lineHeight: "24px",
  cursor: "pointer",
  ":focus-visible": { outline: `2px solid ${vars.color.text}`, outlineOffset: "2px" },
});

export const tip = style({
  display: "none",
  position: "absolute",
  zIndex: 1,
  bottom: "calc(100% + 8px)",
  width: "max-content",
  padding: "6px 10px",
  border: `1px solid ${vars.color.accent}`,
  backgroundColor: vars.color.codeBackground,
  color: vars.color.text,
  fontFamily: vars.font.body,
  fontSize: "0.75rem",
  lineHeight: 1.6,
  selectors: {
    [`${marker}[aria-expanded="true"] + &`]: { display: "block" },
  },
  "@media": {
    // Only where hovering is real: a tapped marker would otherwise keep its tip until the next tap elsewhere.
    "(hover: hover)": { selectors: { [`${markerItem}:hover > &`]: { display: "block" } } },
  },
});

export const furnitureName = style({ fontWeight: 700 });

export const hint = style({
  margin: "10px 0 0",
  textAlign: "center",
  fontSize: "0.75rem",
  color: vars.color.muted,
});
