import type { ComponentProps } from "react";
import * as styles from "./form.css";

type Variant = keyof typeof styles.button;

export function Button({
  variant = "primary",
  type = "button",
  ...button
}: { readonly variant?: Variant } & ComponentProps<"button">) {
  return <button className={styles.button[variant]} type={type} {...button} />;
}
