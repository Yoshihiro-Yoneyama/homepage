import type { Profile } from "@/entities/profile";
import { Markdown } from "@/shared/ui";
import * as styles from "./ProfilePage.css";

type CareerEntry = Profile["career"][number];

export function ProfilePage({ profile }: { readonly profile: Profile | null }) {
  if (profile === null) {
    return (
      <div className={styles.profile}>
        <h1 className={styles.name}>Profile</h1>
        <p className={styles.status}>自己紹介はまだありません</p>
      </div>
    );
  }
  const links = profile.links.filter((link) => link.url.startsWith("https://"));
  return (
    <div className={styles.profile}>
      <h1 className={styles.name}>{profile.name}</h1>
      <Markdown source={profile.bio} />
      {links.length > 0 && (
        <section aria-labelledby="profile-links">
          <h2 id="profile-links" className={styles.heading}>
            リンク
          </h2>
          <ul className={styles.links}>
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
      {profile.career.length > 0 && (
        <section aria-labelledby="profile-career">
          <h2 id="profile-career" className={styles.heading}>
            経歴
          </h2>
          <ol className={styles.career}>
            {profile.career.map((entry) => (
              <li key={`${entry.start}-${entry.organization}`} className={styles.careerEntry}>
                <Period entry={entry} />
                <p className={styles.organization}>{entry.organization}</p>
                <p className={styles.role}>{entry.role}</p>
                {entry.description !== "" && <p className={styles.description}>{entry.description}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function Period({ entry }: { readonly entry: CareerEntry }) {
  return (
    <span className={styles.period}>
      <time dateTime={entry.start}>{entry.start}</time> 〜{" "}
      {entry.end === null ? "現在" : <time dateTime={entry.end}>{entry.end}</time>}
    </span>
  );
}
