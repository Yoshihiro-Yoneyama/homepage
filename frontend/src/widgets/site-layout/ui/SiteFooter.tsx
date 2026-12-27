import { NavLink } from "react-router";
import { SITE_NAME } from "@/shared/config";
import * as styles from "./SiteFooter.css";

const pages = [
  { path: "/legal", label: "運営者情報", french: "Mentions légales" },
  { path: "/privacy", label: "プライバシーポリシー", french: "Confidentialité" },
] as const;

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <nav className={styles.nav} aria-label="サイトについて">
          {pages.map((page) => (
            <NavLink key={page.path} className={styles.link} to={page.path}>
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
