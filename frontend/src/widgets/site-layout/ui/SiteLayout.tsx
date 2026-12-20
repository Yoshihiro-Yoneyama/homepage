import type { ReactNode } from "react";
import { useMatches } from "react-router";
import { siteLocationOf } from "../model/siteLocation";
import { Breadcrumb } from "./Breadcrumb";
import { SiteHeader } from "./SiteHeader";
import * as styles from "./SiteLayout.css";

export function SiteLayout({ children }: { readonly children: ReactNode }) {
  const location = siteLocationOf(useMatches());
  return (
    <div className={styles.site}>
      <SiteHeader currentSection={location.section} />
      <Breadcrumb crumbs={location.crumbs} />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
