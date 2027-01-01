import { SOURCE_REPOSITORY_URL } from "@/shared/config";
import { Sheet } from "@/widgets/site-layout";
import { type Choice, type Decision, homepage } from "../model/works";
import { WorkFigure } from "./WorkFigure";
import * as styles from "./WorkPage.css";

const wholeStructure = "全体の構成";

export function WorkPage() {
  return (
    <Sheet title="実績" titleSize="small">
      <h2 className={styles.title}>{homepage.title}</h2>
      <p className={styles.lead}>
        {homepage.lead}コードは
        <SourceLink />
        にあります。
      </p>
      <MainDecision decision={homepage.decision} />
      <div className={styles.choices}>
        {homepage.choices.map((choice) => (
          <ChoiceText key={choice.title} choice={choice} />
        ))}
      </div>
      <section className={styles.structure}>
        <h3 className={styles.choiceTitle}>{wholeStructure}</h3>
        <WorkFigure title={wholeStructure} figure={homepage.figure} />
        <p className={styles.tools}>
          {homepage.tools}ほかに使ったものと選んだ理由は、
          <SourceLink />
          のREADMEに書いています。
        </p>
      </section>
    </Sheet>
  );
}

function SourceLink() {
  return (
    <a className={styles.source} href={SOURCE_REPOSITORY_URL} target="_blank" rel="noopener noreferrer">
      GitHub
    </a>
  );
}

function MainDecision({ decision }: { readonly decision: Decision }) {
  return (
    <section className={styles.decision}>
      <h3 className={styles.decisionTitle}>{decision.title}</h3>
      <div className={styles.decisionColumns}>
        <div>
          {decision.reasons.map((reason) => (
            <p key={reason} className={styles.reason}>
              {reason}
            </p>
          ))}
        </div>
        <div>
          <div className={styles.record}>
            <ol className={styles.events}>
              {decision.events.map((event) => (
                <li key={event.done} className={styles.event}>
                  {event.done} <code className={styles.eventName}>{event.name}</code>
                </li>
              ))}
            </ol>
            <p className={styles.result}>{decision.result}</p>
          </div>
          <p className={styles.note}>{decision.note}</p>
        </div>
      </div>
    </section>
  );
}

function ChoiceText({ choice }: { readonly choice: Choice }) {
  return (
    <section>
      <h3 className={styles.choiceTitle}>{choice.title}</h3>
      <p className={styles.choiceBody}>{choice.body}</p>
    </section>
  );
}
