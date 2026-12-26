import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { SITE_NAME } from "@/shared/config";
import * as styles from "./AdminLayout.css";
import { LogoutButton } from "./LogoutButton";

export function AdminLayout({ children }: { readonly children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <>
      <header className={styles.header}>
        <Link className={styles.siteName} to="/admin">
          {SITE_NAME} 管理
        </Link>
        <nav className={styles.nav} aria-label="管理">
          <NavLink className={styles.navLink} to="/admin" end>
            記事
          </NavLink>
          <NavLink className={styles.navLink} to="/admin/profile">
            自己紹介
          </NavLink>
          <NavLink className={styles.navLink} to="/admin/publisher">
            運営者情報
          </NavLink>
          <Link className={styles.navLink} to="/">
            サイトを見る
          </Link>
        </nav>
        <div className={styles.logout}>
          <LogoutButton onLoggedOut={() => navigate("/admin/login")} />
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </>
  );
}
