import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const meta = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "4px 0.6em",
  margin: "-16px 0 32px",
  fontSize: "0.8125rem",
  color: vars.color.muted,
});

globalStyle(`${meta} > * + *::before`, { content: '"·" / ""', marginRight: "0.6em" });

globalStyle(`${meta} > div`, { display: "inline-flex" });

export const time = style({
  fontFamily: vars.font.code,
  fontVariantNumeric: "tabular-nums",
});

export const body = style({ maxWidth: "46em" });
