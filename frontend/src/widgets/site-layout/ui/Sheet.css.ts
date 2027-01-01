import { style, styleVariants } from "@vanilla-extract/css";
import { compactScreen, roomyScreen, vars, wideScreen } from "@/shared/theme";

const frameLine = `1px solid ${vars.color.accent}`;

export const sheet = style({
  border: frameLine,
  backgroundColor: `color-mix(in srgb, ${vars.color.background} 85%, transparent)`,
});

export const bar = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "0 8px",
  borderBottom: frameLine,
  fontFamily: vars.font.code,
  fontSize: "0.75rem",
  letterSpacing: "0.1em",
});

export const lead = style({
  display: "flex",
  alignItems: "center",
  minHeight: "44px",
  borderRight: frameLine,
  "@media": { [compactScreen]: { borderRight: "none" } },
});

export const back = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "0.5em",
  alignSelf: "stretch",
  padding: "0 20px",
  color: vars.color.heading,
  textDecoration: "none",
  ":hover": { textDecoration: "underline", textUnderlineOffset: "4px" },
});

export const label = style({
  padding: "12px 20px",
  color: vars.color.muted,
  overflowWrap: "anywhere",
  "@media": { [compactScreen]: { display: "none" } },
});

export const body = style({
  padding: "40px clamp(20px, 4vw, 48px) 48px",
});

const centeredBase = style([
  body,
  { display: "grid", justifyContent: "center", "@media": { [wideScreen]: { paddingBlock: "80px" } } },
]);

export const centered = style([centeredBase, { gridTemplateColumns: "minmax(0, 52em)" }]);

const readingColumn = "minmax(0, 46em)";

const readingBase = style([centeredBase, { gridTemplateColumns: readingColumn, columnGap: "44px" }]);

export const reading = styleVariants({
  alone: [readingBase],
  besideAside: [readingBase, { "@media": { [roomyScreen]: { gridTemplateColumns: `${readingColumn} 13rem` } } }],
});

export const readingText = style({ gridColumn: 1, gridRow: 2, minWidth: 0 });

export const aside = style({
  display: "none",
  "@media": {
    [roomyScreen]: {
      display: "block",
      gridColumn: 2,
      gridRow: 2,
      alignSelf: "start",
      position: "sticky",
      top: "24px",
      maxHeight: "calc(100vh - 48px)",
      overflowY: "auto",
    },
  },
});

export const eyebrow = style({ margin: "0 0 2px", color: vars.color.drawing.roomText });

const titleBase = style({
  fontFamily: vars.font.body,
  fontWeight: 400,
  lineHeight: 1.5,
  color: vars.color.text,
  textWrap: "balance",
  wordBreak: "auto-phrase",
});

export const title = styleVariants({
  document: [titleBase, { margin: "0 0 28px", fontSize: "clamp(1.625rem, 5vw, 2.125rem)", letterSpacing: "0.04em" }],
  room: [titleBase, { margin: "0 0 22px", fontSize: "1.875rem", letterSpacing: "0.02em" }],
  person: [
    titleBase,
    {
      margin: "0 0 20px",
      fontSize: "1.875rem",
      fontWeight: 700,
      lineHeight: 1.35,
      letterSpacing: "0.06em",
    },
  ],
});
