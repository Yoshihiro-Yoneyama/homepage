import { style, styleVariants } from "@vanilla-extract/css";
import { hoverNone, motionAllowed, stackedScreen, tallWideScreen, vars } from "@/shared/theme";
import { spineGap } from "../model/shelfSize";

const shelfWidth = "478px";
const boardWidth = "6px";
const spineHeight = "166px";
const tierHeight = "184px";
const board = `${boardWidth} solid ${vars.color.drawing.furniture}`;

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
  height: tierHeight,
  margin: 0,
  padding: "0 8px",
  listStyle: "none",
  borderBottom: board,
  boxSizing: "content-box",
  "@media": { [stackedScreen]: { paddingInline: "4px" } },
});

export const slot = style({ flex: "none", height: spineHeight });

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
  color: vars.color.background,
  "@media": { [motionAllowed]: { transition: "transform 0.16s ease" } },
  selectors: { [`${spine}:focus-visible &`]: { outline: `3px solid ${vars.color.heading}`, outlineOffset: "3px" } },
});

export const cover = styleVariants(vars.color.book, (backgroundColor) => [coverBase, { backgroundColor }]);

export const pulled = style({
  transform: "translateY(-9px)",
  outline: `3px solid ${vars.color.text}`,
});

export const spineTitle = style({
  writingMode: "vertical-rl",
  padding: "9px 0",
  fontSize: "0.8125rem",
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
