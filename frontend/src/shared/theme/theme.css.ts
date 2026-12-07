import { assignVars, createGlobalThemeContract, globalStyle } from "@vanilla-extract/css";

export const vars = createGlobalThemeContract({
  color: {
    background: "color-background",
    surface: "color-surface",
    text: "color-text",
    muted: "color-muted",
    accent: "color-accent",
    danger: "color-danger",
  },
  space: { small: "space-small", medium: "space-medium", large: "space-large" },
  font: { body: "font-body", code: "font-code" },
});

const light = {
  color: {
    background: "#ffffff",
    surface: "#f6f7f9",
    text: "#1f2328",
    muted: "#59636e",
    accent: "#0b63ce",
    danger: "#c62828",
  },
  space: { small: "0.5rem", medium: "1rem", large: "2rem" },
  font: {
    body: 'system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif',
    code: 'ui-monospace, "SFMono-Regular", Menlo, monospace',
  },
};

const dark = {
  ...light,
  color: {
    background: "#0d1117",
    surface: "#161b22",
    text: "#e6edf3",
    muted: "#9198a1",
    accent: "#4493f8",
    danger: "#f85149",
  },
};

globalStyle(":root", {
  vars: assignVars(vars, light),
  "@media": {
    "(prefers-color-scheme: dark)": { vars: assignVars(vars, dark) },
  },
});
