import { globalStyle, style } from "@vanilla-extract/css";
import { narrowScreen, vars } from "@/shared/theme";

export const heading = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "12px",
  marginBottom: vars.space.large,
});

export const title = style({ margin: 0, fontSize: "1.5rem" });

export const newPost = style({
  fontWeight: 700,
  color: vars.color.background,
  backgroundColor: vars.color.accent,
  borderRadius: "6px",
  padding: "10px 20px",
  textDecoration: "none",
});

export const table = style({
  width: "100%",
  borderCollapse: "collapse",
  "@media": { [narrowScreen]: { display: "block" } },
});

globalStyle(`${table} tbody`, { "@media": { [narrowScreen]: { display: "block" } } });

export const head = style({
  "@media": {
    [narrowScreen]: {
      position: "absolute",
      width: "1px",
      height: "1px",
      overflow: "hidden",
      clipPath: "inset(50%)",
      whiteSpace: "nowrap",
    },
  },
});

export const row = style({
  "@media": {
    [narrowScreen]: {
      display: "grid",
      gridTemplateColumns: "auto 1fr",
      alignItems: "center",
      gap: "8px 12px",
      padding: "14px 0",
      borderBottom: `1px solid ${vars.color.line}`,
    },
  },
});

export const headerCell = style({
  textAlign: "left",
  fontSize: "0.8125rem",
  color: vars.color.muted,
  fontWeight: 400,
  padding: "8px",
  borderBottom: `1px solid ${vars.color.line}`,
});

export const cell = style({
  padding: "12px 8px",
  borderBottom: `1px solid ${vars.color.line}`,
  verticalAlign: "baseline",
  "@media": { [narrowScreen]: { display: "block", padding: 0, borderBottom: 0 } },
});

export const titleCell = style([cell, { "@media": { [narrowScreen]: { gridColumn: "1 / -1" } } }]);

export const date = style({
  fontVariantNumeric: "tabular-nums",
  fontSize: "0.875rem",
  color: vars.color.muted,
  whiteSpace: "nowrap",
});

export const postLink = style({
  color: vars.color.text,
  fontWeight: 700,
  textUnderlineOffset: "4px",
});

export const slug = style({
  display: "block",
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  color: vars.color.muted,
});

export const more = style({ marginTop: vars.space.large });

export const status = style({ color: vars.color.muted });
