import { SOURCE_REPOSITORY_URL } from "@/shared/config";
import { Sheet } from "@/widgets/site-layout";
import { details, facts } from "../model/notes";
import { SitePlan } from "./SitePlan";
import * as styles from "./WorkPage.css";

export function WorkPage() {
  return (
    <Sheet
      label="SHEET A-101 — WORKSHOP / このサイトの平面図"
      back={{ to: "/", label: "1F PLAN に戻る" }}
      title="工房 — このサイトの構成"
    >
      <div className={styles.strip}>
        <dl className={styles.facts}>
          {facts.map((fact) => (
            <div key={fact.label} className={styles.cell}>
              <dt className={styles.factLabel}>{fact.label}</dt>
              <dd className={styles.factValue}>{fact.value}</dd>
            </div>
          ))}
        </dl>
        <div className={`${styles.cell} ${styles.linkCell}`}>
          <a className={styles.sourceLink} href={SOURCE_REPOSITORY_URL} target="_blank" rel="noopener noreferrer">
            GitHub でコードを見る <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
      <SitePlan />
      <div className={styles.details}>
        {details.map((detail) => (
          <div key={detail.label} className={styles.detail}>
            <span className={styles.detailLabel}>{detail.label}</span>
            <h2 className={styles.detailTitle}>{detail.title}</h2>
            <p className={styles.detailBody}>{detail.body}</p>
          </div>
        ))}
      </div>
    </Sheet>
  );
}
