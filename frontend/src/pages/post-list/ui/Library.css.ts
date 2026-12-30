import { style, styleVariants } from "@vanilla-extract/css";
import { hoverNone, motionAllowed, stackedScreen, tallWideScreen, vars } from "@/shared/theme";
import { pullDistance, spineGap, spineHeights, tierHeight, titleMargin, titleSize } from "../model/shelfSize";

const shelfWidth = "478px";
const boardWidth = "6px";
const board = `${boardWidth} solid ${vars.color.drawing.furniture}`;
const litBoard = `color-mix(in srgb, ${vars.color.text} 25%, ${vars.color.drawing.furniture})`;
const shadow = vars.color.drawing.shadow;

function faded(color: string, percent: number): string {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}

const roundedSpine = `linear-gradient(90deg, ${[
  faded(vars.color.background, 50),
  `${faded(vars.color.background, 12)} 4px`,
  `${faded(vars.color.text, 34)} 8px`,
  "transparent 14px",
  "transparent calc(100% - 9px)",
  faded(vars.color.background, 58),
].join(", ")})`;

const spineBand = faded(vars.color.background, 60);

const spineBands = `linear-gradient(${[
  "transparent 4px",
  `${spineBand} 4px 6px`,
  "transparent 6px calc(100% - 6px)",
  `${spineBand} calc(100% - 6px) calc(100% - 4px)`,
  "transparent calc(100% - 4px)",
].join(", ")})`;

export const status = style({ margin: 0, color: vars.color.muted });

export const library = style({
  display: "grid",
  gridTemplateColumns: `${shelfWidth} minmax(0, 1fr)`,
  gap: "28px 44px",
  alignItems: "start",
  "@media": { [stackedScreen]: { gridTemplateColumns: "minmax(0, 1fr)" } },
});

export const shelfColumn = style({
  width: "100%",
  maxWidth: shelfWidth,
  "@media": { [tallWideScreen]: { position: "sticky", top: "24px" } },
});

export const shelfNav = style({
  display: "grid",
  gridTemplateColumns: "1fr auto 1fr",
  gridTemplateAreas: '"previous number next"',
  alignItems: "center",
  gap: "8px",
  minHeight: "44px",
  marginBottom: "8px",
});

const shelfLink = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "0.5em",
  minHeight: "44px",
  color: vars.color.accent,
  textDecoration: "none",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
});

export const previousShelf = style([shelfLink, { gridArea: "previous", justifySelf: "start" }]);

export const nextShelf = style([shelfLink, { gridArea: "next", justifySelf: "end" }]);

export const olderShelf = style([shelfLink, { marginTop: "12px" }]);

export const shelfNumber = style({
  gridArea: "number",
  fontFamily: vars.font.code,
  fontSize: "0.9375rem",
  fontWeight: 700,
  color: vars.color.heading,
  ":focus-visible": { outline: `3px solid ${vars.color.heading}`, outlineOffset: "3px", borderRadius: "4px" },
});

export const bookcase = style({ border: board, borderBottom: 0 });

export const tier = style({
  display: "flex",
  alignItems: "flex-end",
  gap: `${spineGap}px`,
  height: `${tierHeight}px`,
  margin: 0,
  padding: "0 8px",
  listStyle: "none",
  borderBottom: board,
  backgroundImage: `linear-gradient(${shadow}, ${faded(shadow, 35)} 60%)`,
  boxShadow: `inset 8px 0 8px -8px ${shadow}, inset 0 -1px 0 ${litBoard}`,
  boxSizing: "content-box",
  "@media": { [stackedScreen]: { paddingInline: "4px" } },
});

const slotBase = style({ flex: "none" });

export const slot = styleVariants(spineHeights, (height) => [slotBase, { height: `${height}px` }]);

export const spine = style({
  display: "block",
  height: "100%",
  textDecoration: "none",
  ":focus-visible": { outline: "none" },
});

const coverBase = style({
  display: "flex",
  justifyContent: "center",
  height: "100%",
  overflow: "hidden",
  borderRadius: "3px 3px 1px 1px",
  color: vars.color.background,
  backgroundImage: `${roundedSpine}, ${spineBands}`,
  boxShadow: `3px 0 5px -1px ${shadow}`,
  "@media": { [motionAllowed]: { transition: "transform 0.16s ease, box-shadow 0.16s ease" } },
  selectors: { [`${spine}:focus-visible &`]: { outline: `3px solid ${vars.color.heading}`, outlineOffset: "3px" } },
});

export const cover = styleVariants(vars.color.book, (backgroundColor) => [coverBase, { backgroundColor }]);

export const pulled = style({
  transform: `translateY(-${pullDistance}px)`,
  boxShadow: `0 9px 9px -2px ${shadow}, 6px 3px 10px ${shadow}, -4px 3px 8px ${shadow}`,
});

export const spineTitle = style({
  writingMode: "vertical-rl",
  padding: `${titleMargin}px 0`,
  fontSize: `${titleSize / 16}rem`,
  lineHeight: "22px",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

export const pulledBook = style({
  height: "7.5rem",
  paddingTop: "14px",
  overflow: "hidden",
  "@media": { [hoverNone]: { display: "none" } },
});

export const caption = style({
  margin: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  color: vars.color.muted,
});

export const pulledTitle = style({
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
  margin: 0,
  fontSize: "1.0625rem",
  lineHeight: 1.55,
  color: vars.color.text,
  wordBreak: "auto-phrase",
});

export const listHeading = style({
  display: "flex",
  alignItems: "center",
  minHeight: "44px",
  margin: "0 0 8px",
  fontSize: "1.0625rem",
  fontWeight: 400,
  letterSpacing: "0.04em",
  color: vars.color.text,
});

export const rows = style({
  listStyle: "none",
  margin: "0 0 20px",
  padding: 0,
  borderTop: `1px solid ${vars.color.text}`,
});

export const row = style({
  position: "relative",
  padding: "11px 10px",
  borderBottom: `1px solid ${vars.color.line}`,
});

export const rowSelected = style([
  row,
  { backgroundColor: `color-mix(in srgb, ${vars.color.accent} 14%, transparent)` },
]);

export const rowTitle = style({
  fontSize: "1.0625rem",
  lineHeight: 1.55,
  color: vars.color.text,
  textDecoration: "none",
  wordBreak: "auto-phrase",
  "::after": { content: '""', position: "absolute", inset: 0 },
  selectors: {
    "&:focus-visible": { outline: "none" },
    "&:focus-visible::after": { outline: `3px solid ${vars.color.heading}`, outlineOffset: "-3px" },
  },
});

export const details = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "0 14px",
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  fontVariantNumeric: "tabular-nums",
  color: vars.color.muted,
  overflowWrap: "anywhere",
});

export const tags = style({ color: vars.color.accent });
