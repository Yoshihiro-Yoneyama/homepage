import type { ReactNode } from "react";
import { Link } from "react-router";
import { EmailReveal } from "@/entities/publisher";
import type { LegalFact, LegalSection, LegalVersion } from "../model/legalVersion";
import * as styles from "./LegalDocument.css";

export function LegalDocument({ versions }: { readonly versions: readonly LegalVersion[] }) {
  return (
    <>
      <nav className={styles.languages} aria-label="言語">
        {versions.map((version) => (
          <a key={version.lang} className={styles.link} href={`#${version.lang}`} lang={version.lang}>
            {version.name}
          </a>
        ))}
      </nav>
      <div className={styles.versions}>
        {versions.map((version) => (
          <article key={version.lang} id={version.lang} className={styles.version} lang={version.lang}>
            <p className={styles.versionName}>{version.name}</p>
            {version.sections.map((section) => (
              <VersionSection key={section.heading} section={section} lang={version.lang} />
            ))}
          </article>
        ))}
      </div>
    </>
  );
}

const revealLabels = { fr: "Afficher l’adresse e-mail", ja: "メールアドレスを表示" } as const;

function VersionSection({ section, lang }: { readonly section: LegalSection; readonly lang: LegalVersion["lang"] }) {
  return (
    <section>
      <h2 className={styles.heading}>{section.heading}</h2>
      {section.paragraphs?.map((paragraph) => (
        <p key={paragraph} className={styles.paragraph}>
          {paragraph}
        </p>
      ))}
      {section.facts !== undefined && (
        <dl className={styles.facts}>
          {section.facts.map((fact) => (
            <div key={fact.label} className={styles.fact}>
              <dt className={styles.factLabel}>{fact.label}</dt>
              <dd className={styles.factValue}>
                <FactValue fact={fact} revealLabel={revealLabels[lang]} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {section.links !== undefined && (
        <ul className={styles.links}>
          {section.links.map((link) =>
            "email" in link ? (
              <li key="email">
                <EmailReveal email={link.email} label={revealLabels[lang]} className={styles.link} />
              </li>
            ) : (
              <li key={link.href}>
                <DocumentLink href={link.href}>{link.label}</DocumentLink>
              </li>
            ),
          )}
        </ul>
      )}
    </section>
  );
}

function FactValue({ fact, revealLabel }: { readonly fact: LegalFact; readonly revealLabel: string }) {
  if ("email" in fact) {
    return <EmailReveal email={fact.email} label={revealLabel} className={styles.link} />;
  }
  return fact.href === undefined ? fact.value : <DocumentLink href={fact.href}>{fact.value}</DocumentLink>;
}

function DocumentLink({ href, children }: { readonly href: string; readonly children: ReactNode }) {
  if (href.startsWith("/")) {
    return (
      <Link className={styles.link} to={href}>
        {children}
      </Link>
    );
  }
  if (href.startsWith("https://")) {
    return (
      <a className={styles.link} href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return (
    <a className={styles.link} href={href}>
      {children}
    </a>
  );
}
