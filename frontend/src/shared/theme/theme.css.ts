import { createGlobalTheme } from "@vanilla-extract/css";
import { palette } from "./palette";

export const vars = createGlobalTheme(":root", {
  color: palette,
  space: { small: "0.5rem", medium: "1rem", large: "2rem", xlarge: "3.5rem" },
  font: {
    body: '"Noto Sans JP", system-ui, -apple-system, "Hiragino Sans", sans-serif',
    code: '"JetBrains Mono", "Noto Sans JP", ui-monospace, "SFMono-Regular", Menlo, monospace',
  },
  width: { page: "82rem", admin: "60rem", article: "48em" },
});
