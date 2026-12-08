import type { ReactNode } from "react";
import * as styles from "./form.css";

export function Notice({ tone, children }: { readonly tone: "info" | "error"; readonly children: ReactNode }) {
  return (
    <div className={styles.notice[tone]} role={tone === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}
