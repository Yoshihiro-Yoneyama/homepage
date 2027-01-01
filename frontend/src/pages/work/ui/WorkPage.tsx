import { useId } from "react";
import { TechStackTable } from "@/shared/ui";
import { Sheet } from "@/widgets/site-layout";
import { type Term, type Work, works } from "../model/works";
import { WorkFigure } from "./WorkFigure";
import * as styles from "./WorkPage.css";

export function WorkPage() {
  return (
    <Sheet label="SHEET A-102 — ATELIER / S=1:100" back="home" title="実績" titleStyle="room" column="centered">
      {works.map((work) => (
        <WorkSection key={work.number} work={work} />
      ))}
    </Sheet>
  );
}

function WorkSection({ work }: { readonly work: Work }) {
  const headingId = useId();
  return (
    <section className={styles.work} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        <span className={styles.number} aria-hidden="true">
          {work.number}
        </span>
        {work.title}
      </h2>
      <p className={styles.lead}>{work.lead}</p>
      <Terms terms={work.facts} />
      <h3 className={styles.label}>STACK — 技術スタック</h3>
      <TechStackTable rows={work.techStack} />
      <a className={styles.source} href={work.sourceUrl} target="_blank" rel="noopener noreferrer">
        GitHub でコードを見る<span aria-hidden="true">↗</span>
      </a>
      <WorkFigure title={work.title} figure={work.figure} />
      <h3 className={styles.label}>詳細</h3>
      <div className={styles.details}>
        {work.details.map((detail) => (
          <div key={detail.title}>
            <h4 className={styles.detailTitle}>{detail.title}</h4>
            <p className={styles.detailBody}>{detail.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Terms({ terms }: { readonly terms: readonly Term[] }) {
  return (
    <dl className={styles.terms}>
      {terms.map((term) => (
        <div key={term.label} className={styles.term}>
          <dt className={styles.termLabel}>{term.label}</dt>
          <dd className={styles.termValue}>{term.value}</dd>
        </div>
      ))}
    </dl>
  );
}
