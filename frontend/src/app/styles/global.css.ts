import { globalStyle } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

globalStyle(":root", { colorScheme: "dark", scrollbarGutter: "stable" });

globalStyle("*, *::before, *::after", { boxSizing: "border-box" });

globalStyle("body", {
  margin: 0,
  backgroundColor: vars.color.background,
  color: vars.color.text,
  fontFamily: vars.font.body,
  fontSize: "1rem",
  lineHeight: 1.7,
});

globalStyle("a:focus-visible, button:focus-visible", {
  outline: `3px solid ${vars.color.heading}`,
  outlineOffset: "3px",
  borderRadius: "4px",
});
