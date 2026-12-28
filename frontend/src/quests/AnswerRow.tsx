import type { ReactNode } from "react";
import type { QuestAnswerOption, QuestStep } from "@/game/questTypes";
import type { Given } from "./gives";
import { Objective, Row } from "./Row";
import { StepLink } from "./StepLink";
import { otherTasksInWords } from "./tasks";
import { placeInWords } from "./words";
import styles from "./AnswerRow.module.css";

interface AnswerRowProps {
  step: QuestStep;
  answer: QuestAnswerOption;
  /** What it brings, once for each task that brings something else. */
  gives: Given[];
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
  const objective = <Objective task={tasks.at(0)} isAnswer={word !== undefined} />;
  return (
    <Row
      className={styles.row}
      word={word && link(word)}
      objective={
        <>
          {word ? objective : link(objective)} {others && <small>{others}</small>}
          {goesOn && tasks.length > 0 && tasks.every(({ last }) => last) && <small className={styles.end}>With this answer the story ends here.</small>}
        </>
      }
      gives={gives}
      nothing={nothing}
    />
  );
}
