import { Link, NavLink } from "react-router";
import { SITE_NAME } from "@/shared/config";
import * as styles from "./SiteHeader.css";

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Link className={styles.siteName} to="/">
        {SITE_NAME}
      </Link>
      <nav className={styles.nav} aria-label="サイト">
        <NavLink className={styles.navLink} to="/" end>
          記事
        </NavLink>
        <NavLink className={styles.navLink} to="/profile">
          自己紹介
        </NavLink>
      </nav>
    </header>
  );
}
