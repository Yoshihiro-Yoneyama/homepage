import { style, styleVariants } from "@vanilla-extract/css";
import { roomyScreen, vars } from "@/shared/theme";

export const sheet = style({
  border: `1px solid ${vars.color.accent}`,
  backgroundColor: `color-mix(in srgb, ${vars.color.background} 85%, transparent)`,
});

export const body = style({
  padding: "40px clamp(20px, 4vw, 48px) 48px",
});

const readingColumn = "minmax(0, 46em)";

const readingBase = style([
  body,
  { display: "grid", gridTemplateColumns: readingColumn, columnGap: "44px", justifyContent: "center" },
]);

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

const titleBase = style({
  marginTop: 0,
  fontFamily: vars.font.body,
  fontWeight: 400,
  lineHeight: 1.5,
  textWrap: "balance",
  wordBreak: "auto-phrase",
});

export const title = styleVariants({
  large: [
    titleBase,
    {
      marginBottom: "28px",
      fontSize: "clamp(1.625rem, 5vw, 2.125rem)",
      letterSpacing: "0.02em",
      color: vars.color.text,
    },
  ],
  small: [titleBase, { marginBottom: "4px", fontSize: "1rem", color: vars.color.muted }],
});
