import { SOURCE_REPOSITORY_URL } from "@/shared/config";
import { roomHeading, Sheet } from "@/widgets/site-layout";
import { details } from "../model/notes";
import { SitePlan } from "./SitePlan";
import * as styles from "./WorkPage.css";

export function WorkPage() {
  return (
    <Sheet
      label="SHEET A-101 — WORKSHOP / このサイトの平面図"
      back="home"
      title={roomHeading("workshop", "このサイトの構成")}
    >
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
      <p className={styles.source}>
        <a className={styles.sourceLink} href={SOURCE_REPOSITORY_URL} target="_blank" rel="noopener noreferrer">
          GitHub でコードを見る <span aria-hidden="true">↗</span>
        </a>
      </p>
    </Sheet>
  );
}
