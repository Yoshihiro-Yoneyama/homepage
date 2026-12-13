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
  fontSize: "1.0625rem",
  lineHeight: 1.95,
  overflowWrap: "anywhere",
});

globalStyle(`${prose} p`, { margin: "0 0 1.4em" });
globalStyle(`${prose} h2`, { fontSize: "1.375rem", lineHeight: 1.6, margin: "2.2em 0 0.8em" });
globalStyle(`${prose} h2::before`, {
  content: '"## "',
  fontFamily: vars.font.code,
  color: vars.color.accent,
  opacity: 0.8,
});
globalStyle(`${prose} h3`, { fontSize: "1.1875rem", lineHeight: 1.6, margin: "1.8em 0 0.6em" });
globalStyle(`${prose} h3::before`, {
  content: '"### "',
  fontFamily: vars.font.code,
  color: vars.color.accent,
  opacity: 0.8,
});
globalStyle(`${prose} a`, { color: vars.color.accent, textUnderlineOffset: "4px" });
globalStyle(`${prose} :not(pre) > code`, {
  fontFamily: vars.font.code,
  fontSize: "0.88em",
  backgroundColor: vars.color.raised,
  borderRadius: "4px",
  padding: "2px 6px",
});
globalStyle(`${prose} pre`, {
  margin: "0 0 1.6em",
  padding: vars.space.medium,
  overflowX: "auto",
  backgroundColor: vars.color.codeBackground,
  border: `1px solid ${vars.color.line}`,
  borderRadius: "8px",
  fontFamily: vars.font.code,
  fontSize: "0.875rem",
  lineHeight: 1.75,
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
