import type { ReactNode } from "react";
import { GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import type { Outcome, Outcomes, QuestAnswerOption, QuestStep } from "@/game/questTypes";
import { OutcomeLine } from "./Outcomes";
import { StepLink } from "./StepLink";
import { atOnceInWords, otherTasksInWords } from "./tasks";
import { conditionOf, inOneWord, lossesFirst, placeInWords, withoutLinks } from "./words";
import styles from "./AnswerRow.module.css";

interface AnswerRowProps {
  step: QuestStep;
  answer: QuestAnswerOption;
  /** The place of the step on the page. */
  id?: string;
  /** Something comes after the step, at least for some. */
  goesOn: boolean;
}

/** One answer of a step: the word on its button, what then has to be done, and what it brings. All of it leads to the quest. */
export function AnswerRow({ step, answer: { word, tasks, gives }, id, goesOn }: AnswerRowProps) {
  const others = tasks.length > 0 && otherTasksInWords(tasks);
  const link = (children: ReactNode) => (
    <StepLink stop={step} id={id} className={styles.link}>
      <span className={styles.unseen}>{placeInWords(step.place)},</span> {children}
    </StepLink>
  );
  const objective = <Objective tasks={tasks} isAnswer={word !== undefined} />;
  return (
    <li className={word ? `${styles.row} ${styles.withWord}` : styles.row}>
      {word && <p className={styles.word}>{link(word)}</p>}
      <p className={styles.objective}>
        {word ? objective : link(objective)} {others && <small>{others}</small>}
        {goesOn && tasks.length > 0 && tasks.every(({ last }) => last) && <small className={styles.end}>With this answer the story ends here.</small>}
      </p>
      <div className={styles.rewards}>{gives ? <Given gives={gives} /> : <DependingOnTask tasks={tasks} />}</div>
    </li>
  );
}

function Objective({ tasks: [task], isAnswer }: { tasks: QuestAnswerOption["tasks"]; isAnswer: boolean }) {
  if (task?.atOnce) return atOnceInWords(task, isAnswer);
  return task?.objective ? <GameText text={withoutLinks(task.objective)} /> : <NotKnown />;
}

/** Each task brings something else, and nobody can choose the task. */
function DependingOnTask({ tasks }: Pick<QuestAnswerOption, "tasks">) {
  const all = tasks.map(({ gives }) => gives ?? { shown: [], notShown: [] });
  // Whether the game shows it is no difference in what one gets.
  const sameFor = ({ shown, notShown }: Outcomes) => [...shown, ...notShown].map(inOneWord).sort().join();
  const different = [...new Map(all.map((gives) => [sameFor(gives), gives])).values()];
  if (different.length === 1) return <Given gives={different[0]} />;
  return (
    <>
      <p className="muted">Depends on the task:</p>
      <ol className={styles.different}>
        {different.map((gives, index) => (
          <li key={index}>
            <Given gives={gives} />
          </li>
        ))}
      </ol>
    </>
  );
}

function Given({ gives: { shown, notShown } }: { gives: Outcomes }) {
  if (shown.length + notShown.length === 0) return <p className="muted">No reward</p>;
  return (
    <>
      <OutcomeRows outcomes={shown} />
      {notShown.length > 0 && <p className="muted">The game does not show this:</p>}
      <OutcomeRows outcomes={notShown} />
    </>
  );
}

const OutcomeRows = ({ outcomes }: { outcomes: Outcome[] }) =>
  lossesFirst(outcomes).map((outcome, index) => {
    const condition = conditionOf(outcome);
    return (
      <p key={index}>
        {condition && <small>{condition}: </small>}
        <OutcomeLine outcome={outcome} />
      </p>
    );
  });
