import { styleVariants } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

const base = {
  display: "inline-block",
  fontSize: "0.8125rem",
  fontWeight: 700,
  borderRadius: "999px",
  padding: "2px 10px",
  whiteSpace: "nowrap",
} as const;

export const label = styleVariants({
  DRAFT: { ...base, color: vars.color.muted, border: `1px solid ${vars.color.muted}` },
  PUBLISHED: { ...base, color: vars.color.background, backgroundColor: vars.color.accent },
  UNPUBLISHED: { ...base, color: vars.color.text, border: `1px solid ${vars.color.line}` },
  DELETED: { ...base, color: vars.color.muted, textDecoration: "line-through" },
});
