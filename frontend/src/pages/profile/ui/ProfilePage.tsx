import type { Profile } from "@/entities/profile";
import { Markdown } from "@/shared/ui";
import { Sheet } from "@/widgets/site-layout";
import { httpsLinksOf } from "../model/links";
import { techStack } from "../model/techStack";
import * as styles from "./ProfilePage.css";

type CareerEntry = Profile["career"][number];

export function ProfilePage({ profile }: { readonly profile: Profile | null }) {
  const links = httpsLinksOf(profile);
  const career = profile?.career ?? [];
  return (
    <Sheet label="SHEET A-101 — ENTRANCE / S=1:100" back="home" {...headingOf(profile)}>
      {profile === null ? (
        <p className={styles.status}>自己紹介はまだありません</p>
      ) : (
        <div className={styles.bio}>
          <Markdown source={profile.bio} />
        </div>
      )}
      <div className={styles.details}>
        <section aria-labelledby="profile-stack">
          <h2 id="profile-stack" className={styles.heading}>
            SKILLS — 技術スタック
          </h2>
          <dl className={styles.stack}>
            {techStack.map((row) => (
              <div key={row.label} className={styles.stackRow}>
                <dt className={styles.stackLabel}>{row.label}</dt>
                <dd className={styles.stackValue}>{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        {career.length > 0 && (
          <section aria-labelledby="profile-career">
            <h2 id="profile-career" className={styles.heading}>
              CAREER — 経歴
            </h2>
            <ol className={styles.career}>
              {career.map((entry) => (
                <li key={`${entry.start}-${entry.organization}`} className={styles.careerEntry}>
                  <Period entry={entry} />
                  <p className={styles.organization}>{entry.organization}</p>
                  {entry.role !== "" && <p className={styles.note}>{entry.role}</p>}
                  {entry.description !== "" && <p className={styles.description}>{entry.description}</p>}
                </li>
              ))}
            </ol>
          </section>
        )}
        {links.length > 0 && (
          <section aria-labelledby="profile-links">
            <h2 id="profile-links" className={styles.heading}>
              LINKS — リンク
            </h2>
            <ul className={styles.linkList}>
              {links.map((link) => (
                <li key={link.url}>
                  <a className={styles.link} href={link.url} target="_blank" rel="noopener noreferrer">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Sheet>
  );
}

function headingOf(profile: Profile | null) {
  return profile === null
    ? ({ title: "プロフィール", titleStyle: "room" } as const)
    : ({ eyebrow: "プロフィール", title: profile.name, titleStyle: "person" } as const);
}

function Period({ entry }: { readonly entry: CareerEntry }) {
  return (
    <span className={styles.period}>
      <time dateTime={entry.start}>{entry.start}</time> 〜{" "}
      {entry.end === null ? "現在" : <time dateTime={entry.end}>{entry.end}</time>}
    </span>
  );
}
