import { style } from "@vanilla-extract/css";
import { compactScreen, stackedScreen, vars } from "@/shared/theme";

export const bio = style({ maxWidth: "46em", marginBottom: "52px" });

export const columns = style({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr)",
  gap: "44px 64px",
  alignItems: "start",
  "@media": { [compactScreen]: { gridTemplateColumns: "minmax(0, 1fr)" } },
});

export const side = style({ display: "grid", gap: "32px" });

export const heading = style({ margin: "0 0 14px", fontSize: "1.25rem", fontWeight: 700, lineHeight: 1.6 });

export const list = style({ margin: 0, padding: 0, listStyle: "none" });

export const careerEntry = style({
  display: "grid",
  gridTemplateColumns: "12.5rem minmax(0, 1fr)",
  columnGap: "20px",
  padding: "9px 0",
  "@media": { [stackedScreen]: { gridTemplateColumns: "minmax(0, 1fr)" } },
});

export const period = style({ fontVariantNumeric: "tabular-nums", color: vars.color.muted });

export const organization = style({ margin: 0 });

export const note = style({ margin: 0, fontSize: "0.9375rem", color: vars.color.drawing.roomText });

export const description = style([note, { marginTop: "4px", whiteSpace: "pre-line" }]);

export const skill = style({
  margin: 0,
  lineHeight: 1.95,
  selectors: { "& + &": { marginTop: "12px" } },
});

export const link = style({
  color: vars.color.accent,
  textUnderlineOffset: "4px",
});

export const status = style({ margin: "0 0 40px", color: vars.color.muted });
