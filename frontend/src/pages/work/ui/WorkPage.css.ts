import { style } from "@vanilla-extract/css";
import { compactScreen, vars } from "@/shared/theme";

const columns = style({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.25fr) minmax(0, 1fr)",
  columnGap: "56px",
  "@media": { [compactScreen]: { gridTemplateColumns: "minmax(0, 1fr)" } },
});

export const title = style({ margin: 0, fontSize: "1.5rem", fontWeight: 700, lineHeight: 1.5 });

export const lead = style({
  maxWidth: "42em",
  margin: "10px 0 0",
  fontSize: "1.0625rem",
  lineHeight: 1.9,
  color: vars.color.drawing.roomText,
});

export const source = style({ color: vars.color.accent, textUnderlineOffset: "4px" });

export const decision = style({ marginTop: "44px" });

export const decisionTitle = style({
  maxWidth: "20em",
  margin: "0 0 22px",
  fontSize: "clamp(1.625rem, 3.8vw, 2.5rem)",
  fontWeight: 700,
  lineHeight: 1.45,
  textWrap: "balance",
  wordBreak: "auto-phrase",
});

export const decisionColumns = style([columns, { rowGap: "28px", alignItems: "start" }]);

export const reason = style({
  margin: 0,
  lineHeight: 2,
  selectors: { "& + &": { marginTop: "16px" } },
});

export const record = style({
  border: `1px solid ${vars.color.drawing.furniture}`,
  backgroundColor: vars.color.codeBackground,
});

export const events = style({ margin: 0, padding: 0, listStyle: "none" });

export const event = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: "0 16px",
  padding: "10px 16px",
  borderBottom: `1px solid ${vars.color.line}`,
});

export const eventName = style({
  fontFamily: vars.font.code,
  fontSize: "0.8125rem",
  lineHeight: 2,
  color: vars.color.muted,
});

export const result = style({
  margin: 0,
  padding: "10px 16px",
  backgroundColor: vars.color.heading,
  fontWeight: 700,
  color: vars.color.codeBackground,
});

export const note = style({ margin: "10px 0 0", fontSize: "0.875rem", color: vars.color.muted });

export const choices = style([columns, { rowGap: "32px", marginTop: "52px" }]);

export const choiceTitle = style({ margin: 0, fontSize: "1.25rem", fontWeight: 700, lineHeight: 1.6 });

export const choiceBody = style({ margin: "6px 0 0", lineHeight: 1.95, color: vars.color.drawing.roomText });

export const structure = style({ marginTop: "56px" });

export const tools = style({
  maxWidth: "46em",
  margin: "28px 0 0",
  lineHeight: 1.95,
  color: vars.color.drawing.roomText,
});
