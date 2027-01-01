import { Link } from "react-router";
import type { Profile } from "@/entities/profile";
import { Markdown } from "@/shared/ui";
import { Sheet, sectionOf } from "@/widgets/site-layout";
import { careerMonthLabel } from "../model/careerMonth";
import { httpsLinksOf } from "../model/links";
import { skills } from "../model/skills";
import * as styles from "./ProfilePage.css";

type CareerEntry = Profile["career"][number];

export function ProfilePage({ profile }: { readonly profile: Profile | null }) {
  const talks = httpsLinksOf(profile);
  const career = profile?.career ?? [];
  return (
    <Sheet title={profile?.name ?? "プロフィール"}>
      {profile === null ? (
        <p className={styles.status}>自己紹介はまだありません</p>
      ) : (
        <div className={styles.bio}>
          <Markdown source={profile.bio} />
        </div>
      )}
      <div className={styles.columns}>
        {career.length > 0 && (
          <section aria-labelledby="profile-career">
            <h2 id="profile-career" className={styles.heading}>
              経歴
            </h2>
            <ol className={styles.list}>
              {career.map((entry) => (
                <li key={`${entry.start}-${entry.organization}`} className={styles.careerEntry}>
                  <Period entry={entry} />
                  <div>
                    <p className={styles.organization}>{entry.organization}</p>
                    {entry.role !== "" && <p className={styles.note}>{entry.role}</p>}
                    {entry.description !== "" && <p className={styles.description}>{entry.description}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
        <div className={styles.side}>
          <section aria-labelledby="profile-skills">
            <h2 id="profile-skills" className={styles.heading}>
              使っている技術
            </h2>
            <p className={styles.skill}>{skills.making}</p>
            <p className={styles.skill}>
              {skills.running}
              <Link className={styles.link} to={sectionOf("atelier").path}>
                このサイトの構成
              </Link>
              に、その例を載せています。
            </p>
          </section>
          {talks.length > 0 && (
            <section aria-labelledby="profile-talks">
              <h2 id="profile-talks" className={styles.heading}>
                登壇
              </h2>
              <ul className={styles.list}>
                {talks.map((talk) => (
                  <li key={talk.url}>
                    <a className={styles.link} href={talk.url} target="_blank" rel="noopener noreferrer">
                      {talk.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </Sheet>
  );
}

function Period({ entry }: { readonly entry: CareerEntry }) {
  return (
    <span className={styles.period}>
      <time dateTime={entry.start}>{careerMonthLabel(entry.start)}</time>〜
      {entry.end === null ? "現在" : <time dateTime={entry.end}>{careerMonthLabel(entry.end)}</time>}
    </span>
  );
}
