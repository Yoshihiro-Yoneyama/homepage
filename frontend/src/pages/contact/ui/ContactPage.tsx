import { Link } from "react-router";
import { EmailReveal, type Publisher } from "@/entities/publisher";
import { Sheet } from "@/widgets/site-layout";
import * as styles from "./ContactPage.css";

export function ContactPage({ publisher }: { readonly publisher: Publisher | null }) {
  return (
    <Sheet title="お仕事のご相談">
      <div className={styles.column}>
        {publisher === null ? (
          <p className={styles.status}>連絡先は準備中です</p>
        ) : (
          <>
            <p className={styles.paragraph}>メールでお送りください。</p>
            <p className={styles.paragraph}>
              <EmailReveal email={publisher.email} label="メールアドレスを表示" className={styles.mail} />
            </p>
            <p className={styles.paragraph}>
              電話番号は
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
