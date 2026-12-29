import { NavLink } from "react-router";
import { SITE_NAME } from "@/shared/config";
import { footerPages } from "../model/footerPages";
import * as styles from "./SiteFooter.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <nav className={styles.nav} aria-label="サイトについて">
          {footerPages.map((page) => (
            <NavLink key={page.id} className={styles.link} to={page.path}>
              {page.label}
              <span lang="fr">{page.french}</span>
            </NavLink>
          ))}
        </nav>
        <p className={styles.copyright}>© 2026 {SITE_NAME}</p>
      </div>
    </footer>
  );
}
