import { style } from "@vanilla-extract/css";
import { vars } from "@/shared/theme";

export const heading = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "12px 16px",
  marginBottom: vars.space.large,
});

export const title = style({ margin: 0, fontSize: "1.5rem" });

export const back = style({ fontSize: "0.875rem", color: vars.color.accent });

export const lifecycle = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "12px",
  marginTop: vars.space.xlarge,
  paddingTop: vars.space.large,
  borderTop: `1px solid ${vars.color.line}`,
});

export const hint = style({ fontSize: "0.875rem", color: vars.color.muted });

export const status = style({ color: vars.color.muted });
