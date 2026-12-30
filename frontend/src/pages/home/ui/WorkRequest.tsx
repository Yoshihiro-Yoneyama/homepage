import { useId } from "react";
import { mailHrefOf, usePublisher } from "@/entities/publisher";
import { hasProblemCode } from "@/shared/api";
import { heading } from "./homeSection.css";
import * as styles from "./WorkRequest.css";

export function WorkRequest() {
  const headingId = useId();
  const publisher = usePublisher();

  return (
    <section className={styles.request} aria-labelledby={headingId}>
      <h2 id={headingId} className={heading}>
        お仕事のご相談
      </h2>
      {publisher.isPending ? (
        <p className={styles.note}>読み込んでいます</p>
      ) : publisher.isSuccess ? (
        <>
          <p className={styles.note}>メールでお送りください。</p>
          <a className={styles.mail} href={mailHrefOf(publisher.data.email)}>
            {publisher.data.email}
          </a>
        </>
      ) : hasProblemCode(publisher.error, "PUBLISHER_NOT_FOUND") ? (
        <p className={styles.note}>連絡先は準備中です</p>
      ) : (
        <p role="alert">連絡先を読み込めませんでした。時間をおいて、もう一度開いてください。</p>
      )}
    </section>
  );
}
