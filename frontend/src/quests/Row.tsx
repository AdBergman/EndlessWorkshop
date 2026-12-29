import type { ReactNode } from "react";
import { GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import type { QuestTask } from "@/game/questTypes";
import { phone, useMedia } from "@/parts/useMedia";
import { bringsNothing, lossesFirst, unlike, type Line } from "./gives";
import { Hidden, OutcomeLine } from "./Outcomes";
import { useRewardsEra } from "./rewardsEra";
import {
  atOnceInWords,
  beforeInWords,
  behind,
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
import { withoutFullStop, withoutLinks, withoutTerms } from "./words";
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
  /** The word before what it brings: "Also". */
  before?: string;
  /** What stands below all that it brings. */
  later?: ReactNode;
}

/** The answer, what then has to be done and what that brings, side by side as long as the list around it has the room. */
export const Row = ({ word, lines, nothing, isPlain, className }: RowProps) => (
  <li className={[styles.row, word && styles.withWord, className].filter(Boolean).join(" ")}>
    {word && <p className={styles.word}>{word}</p>}
    <div>
      {lines.map(({ objective, before, later, ...line }, index) => (
        <div key={index} className={styles.line}>
          {objective && <p>{objective}</p>}
          <div className={styles.rewards}>
            <Brings line={line} before={before} hasLabel={!before} nothing={nothing} isPlain={isPlain} />
            {later}
          </div>
        </div>
      ))}
    </div>
  </li>
);

/** Rows without rewards of their own, and at their right what all of them bring. */
export const Beside = ({ children, rewards }: { children: ReactNode; rewards: ReactNode }) => (
  <div className={styles.beside}>
    {children}
    <div>{rewards}</div>
  </div>
);

/** What a line is, where no heading stands over it: `Titles` has the same words. A screen reader always hears it. */
export const Label = ({ children }: { children: string }) => <span className={styles.label}>{children}: </span>;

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

interface ObjectiveProps {
  task?: QuestTask;
  isAnswer: boolean;
  /** The Districts and Populations in it can be looked at. */
  hasLinks?: boolean;
}

/** What counts. Without links where all of it is pressed at once. */
export function Objective({ task, isAnswer, hasLinks }: ObjectiveProps) {
  const [era] = useRewardsEra();
  if (task?.atOnce) return atOnceInWords(isAnswer);
  const objective = task && objectiveIn(task, era);
  return objective ? <GameText text={withoutFullStop(hasLinks ? withoutTerms(objective) : withoutLinks(objective))} /> : <NotKnown />;
}

interface ObjectivesProps {
  lines: Line[];
  /** Which of them. */
  index: number;
  isAnswer: boolean;
  /** Without the conditions of the game, where only one stands there, and without links. */
  isShort?: true;
}

/**
 * The tasks of one line: "Have 2 Works (more if you already have that, 7 at most), or another objective, the game decides". Several lines
 * are one such sentence.
 */
export function Objectives({ lines, index, isAnswer, isShort }: ObjectivesProps) {
  const { tasks, decided } = lines[index];
  const [era] = useRewardsEra();
  const isPhone = useMedia(phone);
  const objective = (task?: QuestTask) => <Objective task={task} isAnswer={isAnswer} hasLinks={!isShort && !isPhone} />;
  // The other lines begin with a word of their own: "or", "otherwise".
  const label = index === 0 && !tasks.at(0)?.atOnce && <Label>Objective</Label>;
  if (lines.length === 1) {
    const inWords = isShort ? otherTasksInShort : otherTasksInWords;
    return (
      <>
        {label}
        {objective(tasks.at(0))}
        {tasks.length > 0 && <span className="muted">{inWords(tasks, decided, era)}</span>}
        <Territory task={tasks.at(0)} />
      </>
    );
  }
  const drawn = lastDrawn(lines.flatMap((line) => line.tasks), decided);
  return unlike(tasks).map((task, other) => {
    const when = behind(upToInWords(task), priceInWords(task, era), onlyIfInWords(task), oftenInWords(task));
    return (
      <span key={taskInWords(task)} className={styles.task}>
        {index + other > 0 ? <span className="muted">{beforeInWords(task)} </span> : label}
        {objective(task)}
        <span className="muted">
          {when}
          {drawn.includes(task) && " (the game decides which)"}
        </span>
        <Territory task={task} />
      </span>
    );
  });
}

/** Which one the game can mark. */
const Territory = ({ task }: { task?: QuestTask }) => task?.territory && <span className={`muted ${styles.territory}`}>{task.territory}</span>;

interface BringsProps {
  line: Pick<Line, "gives" | "hidden" | "ends">;
  /** The word before the first of it. */
  before?: string;
  /** It stands in the column of the rewards. */
  hasLabel?: boolean;
  nothing?: string;
  isPlain?: true;
}

/**
 * What a line brings: losses first, and last what the game hides. On a phone a finger opens the quest, wherever it lands, so names there are
 * words.
 */
export function Brings({ line: { gives, hidden, ends }, before, hasLabel, nothing, ...props }: BringsProps) {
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
      {hasLabel && !bringsNothing({ gives, hidden }) && <Label>Reward</Label>}
      {lossesFirst(gives).map((reward, index) => (
        <OutcomeLine key={index} {...reward} before={index === 0 ? before : undefined} isPlain={isPlain} />
      ))}
      <Hidden rewards={hidden} before={gives.length > 0 ? "Also" : before} isPlain={isPlain} />
      {bringsNothing({ gives, hidden }) && nothing && <p className="muted">{nothing}</p>}
    </>
  );
}
