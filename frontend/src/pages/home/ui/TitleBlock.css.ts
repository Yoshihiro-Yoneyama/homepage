import { style } from "@vanilla-extract/css";
import { compactScreen, vars } from "@/shared/theme";
import { inset } from "./homeSection.css";

const frameLine = `1px solid ${vars.color.accent}`;

export const block = style({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.7fr) minmax(max-content, 1.3fr) minmax(max-content, 0.8fr)",
  margin: 0,
  borderBottom: frameLine,
  "@media": { [compactScreen]: { gridTemplateColumns: "minmax(0, 1fr)", paddingBlock: "8px" } },
});

export const field = style({
  display: "flex",
  alignItems: "baseline",
  gap: "14px",
  padding: "7px clamp(12px, 1.6vw, 20px)",
  selectors: {
    "&:first-child": { paddingLeft: inset },
    "& + &": { borderLeft: frameLine },
  },
  "@media": {
    [compactScreen]: {
      padding: `2px ${inset}`,
      selectors: { "& + &": { borderLeft: "none" } },
    },
  },
});

export const label = style({ flex: "none", fontSize: "0.8125rem", color: vars.color.muted });

export const value = style({ margin: 0, lineHeight: "1.875rem" });

export const siteName = style({
  margin: 0,
  fontSize: "1.25rem",
  fontWeight: 700,
  lineHeight: "inherit",
  wordBreak: "auto-phrase",
});
