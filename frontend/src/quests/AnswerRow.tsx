import type { ReactNode } from "react";
import type { QuestStep } from "@/game/questTypes";
import type { Line } from "./gives";
import { Objectives, Row } from "./Row";
import { StepLink } from "./StepLink";
import { backInWords, placeInWords } from "./words";
import styles from "./AnswerRow.module.css";

interface AnswerRowProps {
  step: QuestStep;
  word?: string;
  /** What has to be done and what it brings, one for each task that brings something else. */
  lines: Line[];
  /** The words for a reward that is empty. */
  nothing?: string;
  /** What comes at the end of the road that begins with the answer. */
  later?: ReactNode;
  /** The place of the step on the page. */
  id?: string;
}

/** One answer of a step: the word on its button, what then has to be done, and what it brings. All of it leads to the quest. */
export function AnswerRow({ step, word, lines, nothing, later, id }: AnswerRowProps) {
  const link = (children: ReactNode) => (
    <StepLink stop={step} id={id} className={styles.link}>
      <span className="heard">{placeInWords(step.place)},</span> {children}
    </StepLink>
  );
  return (
    <Row
      className={styles.row}
      word={word && link(word)}
      lines={lines.map((line, index) => {
        const objectives = <Objectives lines={lines} index={index} isAnswer={word !== undefined} />;
        const back = line.tasks.length > 0 && backInWords(line.tasks[0], step);
        return {
          ...line,
          objective: word || index > 0 ? objectives : link(objectives),
          later: (
            <>
              {back && <p className="muted">{back}.</p>}
              {index === 0 && later}
            </>
          ),
        };
      })}
      nothing={nothing}
    />
  );
}
