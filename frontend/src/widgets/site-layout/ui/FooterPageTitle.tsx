import { type FooterPageId, footerPages } from "../model/footerPages";
import * as styles from "./FooterPageTitle.css";

export function FooterPageTitle({ id }: { readonly id: FooterPageId }) {
  const page = footerPages[id];
  return (
    <>
      {page.label}{" "}
      <span className={styles.french} lang="fr">
        {page.french}
      </span>
    </>
  );
}
