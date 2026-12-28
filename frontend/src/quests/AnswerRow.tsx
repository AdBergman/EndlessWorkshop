import type { ReactNode } from "react";
import { GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import type { Outcomes, QuestAnswerOption, QuestStep } from "@/game/questTypes";
import { isEmpty } from "./gives";
import { OutcomeWithCondition } from "./Outcomes";
import { StepLink } from "./StepLink";
import { atOnceInWords, otherTasksInWords } from "./tasks";
import { lossesFirst, placeInWords, withoutLinks } from "./words";
import styles from "./AnswerRow.module.css";

interface AnswerRowProps {
  step: QuestStep;
  answer: QuestAnswerOption;
  /** What it brings, once for each task that brings something else. */
  gives: Outcomes[];
  /** The words for a reward that is empty. */
  nothing?: string;
  /** The place of the step on the page. */
  id?: string;
  /** Something comes after the step, at least for some. */
  goesOn: boolean;
}

/** One answer of a step: the word on its button, what then has to be done, and what it brings. All of it leads to the quest. */
export function AnswerRow({ step, answer: { word, tasks }, gives, nothing, id, goesOn }: AnswerRowProps) {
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
      <div className={styles.rewards}>{gives.length === 1 ? <Given gives={gives[0]} nothing={nothing} /> : <DependingOnTask gives={gives} nothing={nothing} />}</div>
    </li>
  );
}

function Objective({ tasks: [task], isAnswer }: { tasks: QuestAnswerOption["tasks"]; isAnswer: boolean }) {
  if (task?.atOnce) return atOnceInWords(task, isAnswer);
  return task?.objective ? <GameText text={withoutLinks(task.objective)} /> : <NotKnown />;
}

/** Each task brings something else, and nobody can choose the task. */
const DependingOnTask = ({ gives, nothing }: Pick<AnswerRowProps, "gives" | "nothing">) => (
  <>
    <p className="muted">Depends on the task:</p>
    <ol className={styles.different}>
      {gives.map((ofTask, index) => (
        <li key={index}>
          <Given gives={ofTask} nothing={nothing} />
        </li>
      ))}
    </ol>
  </>
);

function Given({ gives, nothing }: { gives: Outcomes; nothing?: string }) {
  if (isEmpty(gives)) return nothing && <p className="muted">{nothing}</p>;
  return (
    <>
      <OutcomeRows outcomes={gives.shown} />
      {gives.notShown.length > 0 && <p className="muted">The game does not show this:</p>}
      <OutcomeRows outcomes={gives.notShown} />
    </>
  );
}

const OutcomeRows = ({ outcomes }: { outcomes: Outcomes["shown"] }) =>
  lossesFirst(outcomes).map((outcome, index) => (
    <p key={index}>
      <OutcomeWithCondition outcome={outcome} />
    </p>
  ));
