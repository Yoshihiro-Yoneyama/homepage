import { createGlobalTheme } from "@vanilla-extract/css";

export const vars = createGlobalTheme(":root", {
  color: {
    background: "#262865",
    raised: "#323270",
    codeBackground: "#1b1c4a",
    line: "#3f408a",
    text: "#fafafa",
    muted: "#a9aacc",
    accent: "#9ddfd3",
    heading: "#fec93b",
    trace: "#4c4c6c",
    grid: "#2d2e6c",
    drawing: { axis: "#4c4c8c", furniture: "#6b6ca8", wall: "#e8e9f5", roomText: "#c9cae6" },
  },
  space: { small: "0.5rem", medium: "1rem", large: "2rem", xlarge: "3.5rem" },
  font: {
    body: '"Noto Sans JP", system-ui, -apple-system, "Hiragino Sans", sans-serif',
    code: '"JetBrains Mono", "Noto Sans JP", ui-monospace, "SFMono-Regular", Menlo, monospace',
  },
  width: { page: "82rem", admin: "60rem", article: "48em" },
});
