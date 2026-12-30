import { style } from "@vanilla-extract/css";
import { compactScreen } from "@/shared/theme";

export const wide = style({ "@media": { [compactScreen]: { display: "none" } } });

export const compact = style({ display: "none", "@media": { [compactScreen]: { display: "inline" } } });
