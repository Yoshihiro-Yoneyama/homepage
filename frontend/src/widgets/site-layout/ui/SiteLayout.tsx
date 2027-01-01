import type { ReactNode } from "react";
import { useLocation, useMatches } from "react-router";
import { siteLocationOf } from "../model/siteLocation";
import { Breadcrumb } from "./Breadcrumb";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import * as styles from "./SiteLayout.css";

export function SiteLayout({ children }: { readonly children: ReactNode }) {
  const { pathname, state } = useLocation();
  const location = siteLocationOf(useMatches(), state);
  return (
    <div className={styles.site}>
      <SiteHeader currentSection={location.section} />
      <Breadcrumb crumbs={location.crumbs} />
      <main key={pathname} className={styles.main}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
