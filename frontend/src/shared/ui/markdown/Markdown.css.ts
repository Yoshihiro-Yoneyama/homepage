import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const image = style({
  display: "block",
  maxWidth: "100%",
  height: "auto",
  margin: "0 auto",
  borderRadius: "6px",
});

export const blockedImage = style({
  color: vars.color.muted,
  fontSize: "0.875rem",
});

export const prose = style({
  fontSize: "1rem",
  lineHeight: 2,
  overflowWrap: "anywhere",
});

globalStyle(`${prose} > :last-child`, { marginBottom: 0 });
globalStyle(`${prose} p`, { margin: "0 0 1.25em" });
globalStyle(`${prose} h2`, {
  fontSize: "1.3125rem",
  lineHeight: 1.6,
  margin: "2.25rem 0 0.75rem",
  paddingBottom: "6px",
  borderBottom: `1px solid ${vars.color.line}`,
});
globalStyle(`${prose} h3`, { fontSize: "1.125rem", lineHeight: 1.6, margin: "1.75rem 0 0.5rem" });
globalStyle(`${prose} :is(h2, h3)`, { scrollMarginTop: "24px" });
globalStyle(`${prose} a`, { color: vars.color.accent, textUnderlineOffset: "4px" });
globalStyle(`${prose} :not(pre) > code`, {
  fontFamily: vars.font.code,
  fontSize: "0.88em",
  backgroundColor: vars.color.raised,
  borderRadius: "4px",
  padding: "2px 6px",
});
globalStyle(`${prose} pre`, {
  margin: "0 0 1.5em",
  padding: "18px 22px",
  overflowX: "auto",
  backgroundColor: vars.color.codeBackground,
  border: `1px solid ${vars.color.line}`,
  fontFamily: vars.font.code,
  fontSize: "0.875rem",
  lineHeight: 1.7,
  tabSize: 2,
});
globalStyle(`${prose} pre code`, { fontFamily: "inherit" });
globalStyle(`${prose} ul, ${prose} ol`, { paddingLeft: "1.4em", margin: "0 0 1.4em" });
globalStyle(`${prose} li`, { marginBottom: "0.4em" });
globalStyle(`${prose} li::marker`, { color: vars.color.accent });
globalStyle(`${prose} blockquote`, {
  margin: "0 0 1.4em",
  padding: "4px 0 4px 20px",
  borderLeft: `3px solid ${vars.color.heading}`,
  color: vars.color.muted,
});
globalStyle(`${prose} table`, { borderCollapse: "collapse", margin: "0 0 1.6em", display: "block", overflowX: "auto" });
globalStyle(`${prose} th, ${prose} td`, {
  border: `1px solid ${vars.color.line}`,
  padding: "6px 12px",
  minWidth: "5em",
  wordBreak: "auto-phrase",
});
globalStyle(`${prose} th`, { whiteSpace: "nowrap" });
