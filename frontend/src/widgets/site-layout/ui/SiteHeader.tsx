import { Link } from "react-router";
import { SITE_NAME } from "@/shared/config";
import { type SectionId, sections } from "../model/sections";
import * as styles from "./SiteHeader.css";

export function SiteHeader({ currentSection }: { readonly currentSection: SectionId | undefined }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link className={styles.siteName} to="/">
          {SITE_NAME}
        </Link>
        <nav className={styles.nav} aria-label="サイト">
          {sections.map((section) => (
            <Link
              key={section.id}
              className={styles.tab}
              to={section.path}
              aria-current={section.id === currentSection ? "page" : undefined}
            >
              {section.label} <span className={styles.room}>{section.room}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
