import type { ReactNode } from "react";
import { GameText } from "@/game/GameText";
import { useMyGame } from "@/game/myGame";
import { NotKnown } from "@/game/NotKnown";
import type { QuestTask } from "@/game/questTypes";
import { phone, useMedia } from "@/parts/useMedia";
import { bringsNothing, lossesFirst, unlike, type Line } from "./gives";
import { useExplains } from "./ladder";
import { Hidden, OutcomeLine } from "./Outcomes";
import {
  atOnceInWords,
  beforeInWords,
  lastDrawn,
  objectiveIn,
  oftenInWords,
  onlyIfInWords,
  otherTasksInShort,
  otherTasksInWords,
  priceInWords,
  taskInWords,
  upToInWords,
} from "./tasks";
import { withoutFullStop, withoutLinks } from "./words";
import styles from "./Row.module.css";

interface RowProps {
  /** The word on the button, where the quest asks something. */
  word?: ReactNode;
  /** More than one where each task brings something else. */
  lines: RowLine[];
  /** The words for a reward that is empty. */
  nothing?: string;
  /** The names in it are words, and only the row leads somewhere. */
  isPlain?: true;
  className?: string;
}

interface RowLine extends Pick<Line, "gives" | "hidden" | "ends"> {
  /** Absent: the row is about all answers, or it stands once above them. */
  objective?: ReactNode;
  /** What stands below all that it brings. */
  later?: ReactNode;
}

/** The answer, what then has to be done and what that brings, side by side as long as the list around it has the room. */
export const Row = ({ word, lines, nothing, isPlain, className }: RowProps) => (
  <li className={[styles.row, word && styles.withWord, className].filter(Boolean).join(" ")}>
    {word && <p className={styles.word}>{word}</p>}
    <div>
      {lines.map(({ objective, later, ...line }, index) => (
        <div key={index} className={styles.line}>
          {objective && <p>{objective}</p>}
          <div className={styles.rewards}>
            <Brings line={line} nothing={nothing} isPlain={isPlain} />
            {later}
          </div>
        </div>
      ))}
    </div>
  </li>
);

/** Over the columns of the rows, as long as these stand side by side. */
export const Titles = ({ of }: { of: string[] }) => (
  <div className={`${styles.titles} ${of.length > 2 ? styles.withWord : ""}`} aria-hidden="true">
    {of.map((title) => (
      <span key={title} className="kicker">
        {title}
      </span>
    ))}
  </div>
);

/** What counts, without the links in it: all of the row leads to the quest. */
export function Objective({ task, isAnswer }: { task?: QuestTask; isAnswer: boolean }) {
  const [{ era }] = useMyGame();
  if (task?.atOnce) return atOnceInWords(isAnswer);
  const objective = task && objectiveIn(task, era);
  return objective ? <GameText text={withoutFullStop(withoutLinks(objective))} /> : <NotKnown />;
}

interface ObjectivesProps {
  lines: Line[];
  /** Which of them. */
  index: number;
  isAnswer: boolean;
  /** Without the conditions of the game, where only one stands there. */
  isShort?: true;
}

/** The tasks of one line: "Have 2 Works or up to 7, or another objective, the game decides". Several lines are one such sentence. */
export function Objectives({ lines, index, isAnswer, isShort }: ObjectivesProps) {
  const { tasks, decided } = lines[index];
  const explains = useExplains();
  const [{ era }] = useMyGame();
  const objective = (task?: QuestTask) => <Objective task={task} isAnswer={isAnswer} />;
  if (lines.length === 1) {
    const inWords = isShort ? otherTasksInShort : otherTasksInWords;
    const others = tasks.length > 0 && inWords(tasks, decided, explains(tasks[0]), era);
    return (
      <>
        {objective(tasks.at(0))} <Territory task={tasks.at(0)} />
        {others && <small>{others}</small>}
      </>
    );
  }
  const drawn = lastDrawn(lines.flatMap((line) => line.tasks), decided);
  return unlike(tasks).map((task, other) => {
    const when = [priceInWords(task, era), upToInWords(task, explains(task)), onlyIfInWords(task), oftenInWords(task)].filter(Boolean).join(", ");
    return (
      <span key={taskInWords(task)} className={styles.task}>
        {index + other > 0 && <small>{beforeInWords(task)} </small>}
        {objective(task)} {when && <small>{when} </small>}
        {drawn.includes(task) && <small>(the game decides which) </small>}
        <Territory task={task} />
      </span>
    );
  });
}

/** Which one the game can mark. */
const Territory = ({ task }: { task?: QuestTask }) => task?.territory && <small className={styles.territory}>{task.territory}</small>;

interface BringsProps {
  line: Pick<Line, "gives" | "hidden" | "ends">;
  nothing?: string;
  isPlain?: true;
}

/**
 * What a line brings: losses first, and last what the game hides. On a phone a finger opens the quest, wherever it lands, so names there are
 * words.
 */
export function Brings({ line: { gives, hidden, ends }, nothing, ...props }: BringsProps) {
  const isPhone = useMedia(phone);
  const isPlain = props.isPlain || isPhone;
  return (
    <>
      {ends !== undefined && (
        <p>
          {ends && `${ends}: `}
          <strong>{ends ? "the story ends here" : "The story ends here"}</strong>
        </p>
      )}
      {lossesFirst(gives).map((reward, index) => (
        <OutcomeLine key={index} {...reward} isPlain={isPlain} />
      ))}
      <Hidden rewards={hidden} isPlain={isPlain} />
      {bringsNothing({ gives, hidden }) && nothing && <p className="muted">{nothing}</p>}
    </>
  );
}
