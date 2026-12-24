import { style } from "@vanilla-extract/css";
import { compactScreen, vars } from "@/shared/theme";

export const figure = style({ margin: "0 0 44px" });

const captionRoom = "72px";

const smallestReadableHeight = "480px";

const image = style({ width: "auto", maxWidth: "100%", height: "auto", marginInline: "auto" });

export const full = style([
  image,
  {
    display: "block",
    maxHeight: `max(${smallestReadableHeight}, calc(100svh - ${captionRoom}))`,
    "@media": { [compactScreen]: { display: "none" } },
  },
]);

export const compact = style([image, { display: "none", "@media": { [compactScreen]: { display: "block" } } }]);

export const caption = style({
  marginTop: "12px",
  textAlign: "center",
  fontSize: "0.8125rem",
  color: vars.color.muted,
  "@media": { [compactScreen]: { display: "none" } },
});

export const open = style({
  display: "none",
  width: "100%",
  minHeight: "48px",
  marginTop: "20px",
  padding: "8px 12px",
  border: `1px solid ${vars.color.accent}`,
  backgroundColor: "transparent",
  color: vars.color.accent,
  fontFamily: vars.font.body,
  fontSize: "0.9375rem",
  cursor: "pointer",
  "@media": { [compactScreen]: { display: "block" } },
});
