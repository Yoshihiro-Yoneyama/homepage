import { httpsLinksOf, type Profile } from "@/entities/profile";
import { Sheet } from "@/widgets/site-layout";
import * as styles from "./ContactPage.css";

export function ContactPage({ profile }: { readonly profile: Profile | null }) {
  const links = httpsLinksOf(profile);
  return (
    <Sheet
      label="SHEET A-104 — POST / お問い合わせ"
      back={{ to: "/", label: "1F PLAN に戻る" }}
      title="郵便受け — Contact"
    >
      <div className={styles.column}>
        <p className={styles.lead}>お仕事のご相談は、下の連絡先からどうぞ。</p>
        {links.length === 0 ? (
          <p className={styles.status}>連絡先はまだありません</p>
        ) : (
          <ul className={styles.links} aria-label="連絡先">
            {links.map((link) => (
              <li key={link.url}>
                <a className={styles.link} href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  );
}
