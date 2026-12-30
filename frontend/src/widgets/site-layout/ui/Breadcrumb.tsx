import { Link } from "react-router";
import type { Crumb } from "../model/siteLocation";
import * as styles from "./Breadcrumb.css";
import { ScreenText } from "./ScreenText";

export function Breadcrumb({ crumbs }: { readonly crumbs: readonly Crumb[] }) {
  return (
    <nav className={styles.breadcrumb} aria-label="現在地">
      <ol className={styles.list}>
        {crumbs.map((crumb) => (
          <li key={crumb.path} className={styles.item}>
            {crumb.current ? (
              <span aria-current="page">
                <CrumbLabel crumb={crumb} />
              </span>
            ) : (
              <Link className={styles.link} to={crumb.path}>
                <CrumbLabel crumb={crumb} />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function CrumbLabel({ crumb }: { readonly crumb: Crumb }) {
  return crumb.french === undefined ? (
    <ScreenText wide={crumb.label} compact={crumb.compactLabel} />
  ) : (
    <>
      {crumb.label} — <span lang="fr">{crumb.french}</span>
    </>
  );
}
