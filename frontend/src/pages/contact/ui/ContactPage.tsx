import { Link } from "react-router";
import { mailHrefOf, type Publisher } from "@/entities/publisher";
import { roomHeading, Sheet } from "@/widgets/site-layout";
import * as styles from "./ContactPage.css";

export function ContactPage({ publisher }: { readonly publisher: Publisher | null }) {
  return (
    <Sheet label="SHEET A-104 — POST / お問い合わせ" back="home" title={roomHeading("contact", "Contact")}>
      <div className={styles.column}>
        {publisher === null ? (
          <p className={styles.status}>連絡先は準備中です</p>
        ) : (
          <>
            <p className={styles.paragraph}>お仕事のご相談は、メールでお送りください。</p>
            <p className={styles.paragraph}>
              <a className={styles.mail} href={mailHrefOf(publisher.email)}>
                {publisher.email}
              </a>
            </p>
            <p className={styles.paragraph}>
              電話番号は、
              <Link className={styles.link} to="/legal">
                運営者情報
              </Link>
              にあります。
            </p>
          </>
        )}
      </div>
    </Sheet>
  );
}
