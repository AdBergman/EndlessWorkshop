import { Fragment, type ReactNode } from "react";
import { GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import type { Outcomes, QuestTask } from "@/game/questTypes";
import { phone, useMedia } from "@/parts/useMedia";
import { isEmpty, type Given as GivenByTask } from "./gives";
import { OutcomeWithCondition } from "./Outcomes";
import { atOnceInWords, caseInWords, taskInWords } from "./tasks";
import { lossesFirst, withoutLinks } from "./words";
import styles from "./Row.module.css";

interface RowProps {
  /** The word on the button, where the quest asks something. */
  word?: ReactNode;
  objective: ReactNode;
  /** What it brings, once for each task that brings something else. */
  gives: GivenByTask[];
  /** The words for a reward that is empty. */
  nothing?: string;
  className?: string;
}

/** What has to be done and what it brings, side by side as long as the list around it has the room. */
export const Row = ({ word, objective, gives, nothing, className }: RowProps) => (
  <li className={[styles.row, word && styles.withWord, className].filter(Boolean).join(" ")}>
    {word && <p className={styles.word}>{word}</p>}
    <p className={styles.objective}>{objective}</p>
    <div className={styles.rewards}>
      {gives.length === 1 ? <Given gives={gives[0]} nothing={nothing} /> : <DependingOnTask gives={gives} nothing={nothing} isAnswer={!!word} />}
    </div>
  </li>
);

/** What counts, without the links in it: all of the row leads to the quest. */
export function Objective({ task, isAnswer }: { task?: QuestTask; isAnswer: boolean }) {
  if (task?.atOnce) return atOnceInWords(task, isAnswer);
  return task?.objective ? <GameText text={withoutLinks(task.objective)} /> : <NotKnown />;
}

/** Each task brings something else, and nobody can choose the task. So each stands before what it brings. */
function DependingOnTask({ gives, nothing, isAnswer }: Pick<RowProps, "gives" | "nothing"> & { isAnswer: boolean }) {
  const all = gives.flatMap(({ tasks = [] }) => tasks);
  const words = all.map(taskInWords);
  // Nothing in the file tells them apart.
  const areAlike = new Set(words).size === 1 && !all.some(caseInWords);
  const hasTwin = (task: QuestTask) => words.filter((other) => other === taskInWords(task)).length > 1;
  return (
    <>
      <p className="muted">{areAlike ? "The game decides which:" : "Depends on the task:"}</p>
      <ol className={styles.different}>
        {gives.map((ofTask, index) => (
          <li key={index}>
            {!areAlike && (
              <p className={styles.task}>
                {ofTask.tasks?.map((task, index) => (
                  <Fragment key={index}>
                    {index > 0 && " or "}
                    {(hasTwin(task) && caseInWords(task)) || <Objective task={task} isAnswer={isAnswer} />}
                  </Fragment>
                ))}
              </p>
            )}
            <Given gives={ofTask} nothing={nothing} />
          </li>
        ))}
      </ol>
    </>
  );
}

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

/** On a phone a finger opens the quest, wherever it lands. The names there are words, and the quest has their links. */
function OutcomeRows({ outcomes }: { outcomes: Outcomes["shown"] }) {
  const isPhone = useMedia(phone);
  return lossesFirst(outcomes).map((outcome, index) => (
    <p key={index}>
      <OutcomeWithCondition outcome={outcome} isPlain={isPhone} />
    </p>
  ));
}
