import type { ReactNode } from "react";
import { useLocation, useMatches } from "react-router";
import { siteLocationOf } from "../model/siteLocation";
import { Breadcrumb } from "./Breadcrumb";
import { SiteHeader } from "./SiteHeader";
import * as styles from "./SiteLayout.css";

export function SiteLayout({ children }: { readonly children: ReactNode }) {
  const location = siteLocationOf(useMatches());
  const { pathname } = useLocation();
  return (
    <div className={styles.site}>
      <SiteHeader currentSection={location.section} />
      <Breadcrumb crumbs={location.crumbs} />
      {/* A new key per path mounts a fresh <main>, so its enter animation plays on every page change. */}
      <main key={pathname} className={styles.main}>
        {children}
      </main>
    </div>
  );
}
