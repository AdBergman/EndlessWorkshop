import type { ReactNode } from "react";
import type { QuestStep } from "@/game/questTypes";
import type { Line } from "./gives";
import { Objectives, Row } from "./Row";
import { backInWords } from "./words";

interface AnswerRowProps {
  step: QuestStep;
  word?: string;
  /** What has to be done and what it brings, one for each task that brings something else. */
  lines: Line[];
  /** The word before what it brings, where it is not all that one gets. */
  before?: string;
  /** The words for a reward that is empty. */
  nothing?: string;
  /** What comes at the end of the road that begins with the answer. */
  later?: ReactNode;
}

/** One answer of a step: the word on its button, what then has to be done, and what it brings. */
export const AnswerRow = ({ step, word, lines, before, nothing, later }: AnswerRowProps) => (
  <Row
    word={word}
    lines={lines.map((line, index) => {
      const back = line.tasks.length > 0 && backInWords(line.tasks[0], step);
      return {
        ...line,
        before,
        objective: <Objectives lines={lines} index={index} isAnswer={word !== undefined} />,
        later: (
          <>
            {back && <p>{back}.</p>}
            {index === 0 && later}
          </>
        ),
      };
    })}
    nothing={nothing}
  />
);
