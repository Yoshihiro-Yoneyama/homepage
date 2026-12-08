import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";
import * as styles from "./SiteLayout.css";

export function SiteLayout({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className={styles.main}>{children}</main>
    </>
  );
}
