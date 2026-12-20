import { Link } from "react-router";
import type { Crumb } from "../model/siteLocation";
import * as styles from "./Breadcrumb.css";

export function Breadcrumb({ crumbs }: { readonly crumbs: readonly Crumb[] }) {
  return (
    <nav className={styles.breadcrumb} aria-label="現在地">
      <ol className={styles.list}>
        {crumbs.map((crumb) => (
          <li key={crumb.path} className={styles.item}>
            {crumb.current ? (
              <span aria-current="page">{crumb.label}</span>
            ) : (
              <Link className={styles.link} to={crumb.path}>
                {crumb.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
