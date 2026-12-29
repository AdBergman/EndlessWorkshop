import type { ReactNode } from "react";
import type { MajorFactionAnswer } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { NotKnown } from "@/game/NotKnown";
import type { QuestAnswer, QuestAnswerOption, QuestPrice, QuestStoryAnswer, QuestTask } from "@/game/questTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref, Text } from "@/game/types";
import { actionPrice, actionWait, anyOf, numberInWords, textInWords } from "@/game/words";
import { flatSteps } from "./chapters";
import { KeptFold } from "./KeptFold";
import { AllValues } from "./Outcomes";
import { Rewards } from "./Rewards";
import { StepLink } from "./StepLink";
import { atOnceInWords, groupsOf, ladderInWords, objectiveOf, oftenInWords, withHiddenConditions } from "./tasks";
import { inSentence, numberOf, sameOfAll, stopInWords, valueInEra } from "./words";
import styles from "./AnswerColumn.module.css";

interface AnswerColumnProps {
  quest: QuestAnswer;
  answer: QuestAnswerOption;
  /** Undefined while it is on the way, and outside a story. */
  story?: QuestStoryAnswer;
  /** Every task of the quest pacifies, and the page says it once. */
  pacifies: boolean;
}

/** One of the buttons that the game shows: what then has to be done, what it brings and where it leads. */
export function AnswerColumn({ quest, answer, story, pacifies }: AnswerColumnProps) {
  const { word, tasks, gives } = answer;
  const faction = quest.place?.faction;
  const groups = groupsOf(answer);
  const hidden = withHiddenConditions(answer);
  // What is the same for all tasks stands once, at the end.
  const isNextShared = sameOfAll(tasks, ({ leadsTo, last }) => leadsTo?.quest.key ?? (last && quest.place && "the end")) !== undefined;
  const isFailureShared = sameOfAll(tasks, ({ ifItFails }) => ifItFails?.quest.key) !== undefined;
  const [first] = tasks;
  return (
    <section className={styles.answer} aria-label={word}>
      {/* The only answer has no word. What stands in it still belongs under a heading, for a screen reader. */}
      <h2 className={word ? undefined : "heard"}>{word ?? "Objectives"}</h2>
      {tasks.length === 0 && (
        <p>
          What has to be done: <NotKnown />
        </p>
      )}
      {groups.map(({ says, word: before, onlyIf, tasks }, index) => (
        <div key={index} className={index > 0 ? styles.later : undefined}>
          {index === 0 && <h3 className="kicker">What to do</h3>}
          {says && <p className={styles.says}>{says}</p>}
          <ul className={tasks.length > 1 ? styles.several : undefined}>
            {tasks.map((task, index) => (
              <li key={index} className={task.gives && styles.withRewards}>
                <div>
                  <Task
                    task={task}
                    before={before}
                    openCondition={onlyIf}
                    isStorySaid={task !== first && textOf(task) === textOf(first)}
                    faction={faction}
                    isAnswer={word !== undefined}
                  />
                  {!isFailureShared && <Failure task={task} quest={quest} />}
                  {!isNextShared && <Next task={task} quest={quest} story={story} isOneOfSeveral />}
                </div>
                {task.gives && <Rewards gives={task.gives} faction={faction} pacifies={pacifies} />}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {hidden.some(({ onlyIf }) => onlyIf.length > 0) && (
        <KeptFold
          id={`when ${word}`}
          title={hidden.length > 1 ? "When the game gives which" : "When the game gives it"}
          className={styles.when}
        >
          <ul>
            {hidden.map(({ objective, onlyIf, needs }, index) => (
              <li key={index}>
                {hidden.length > 1 && <strong>{textInWords(objective ?? [])}: </strong>}
                {whenInWords(onlyIf.length > 0 ? onlyIf : needs)}
              </li>
            ))}
          </ul>
        </KeptFold>
      )}
      {gives && <Rewards gives={gives} faction={faction} pacifies={pacifies} />}
      {(isNextShared || isFailureShared) && (
        <footer>
          {isFailureShared && <Failure task={first} quest={quest} />}
          {isNextShared && <Next task={first} quest={quest} story={story} />}
        </footer>
      )}
    </section>
  );
}

const whenInWords = (conditions: string[]) => (conditions.length > 0 ? `only if ${anyOf(conditions)}` : "can always come");

const textOf = ({ story }: QuestTask) => textInWords(story ?? []);

interface TaskProps {
  task: QuestTask;
  /** One word before the objective. */
  before?: string;
  /** When it is this one of several. Other conditions stand in a fold. */
  openCondition?: string;
  /** The task above it has the same sentence of the story. */
  isStorySaid: boolean;
  faction?: Ref;
  /** The quest asks something, and this belongs to one of the answers. */
  isAnswer: boolean;
}

function Task({ task, before, openCondition, isStorySaid, faction, isAnswer }: TaskProps) {
  const { atOnce, mostOften, territory, action, price, numbers, onlyIf, failsWhen } = task;
  const story = isStorySaid ? undefined : task.story;
  const objective = objectiveOf(task);
  if (atOnce) {
    return (
      <>
        <p className={styles.objective}>{atOnceInWords(task, isAnswer)}</p>
        {isAnswer && onlyIf.length > 0 && <p className={styles.note}>Only if {anyOf(onlyIf)}.</p>}
        <StoryText text={story} />
      </>
    );
  }
  return (
    <>
      <p className={styles.objective}>
        {before && <span className={styles.says}>{before} </span>}
        {objective ? <GameText text={objective} /> : <NotKnown />}
        {mostOften && <small> {oftenInWords(task)}</small>}
      </p>
      {territory && <p className={styles.note}>The Territory is {territory}.</p>}
      {openCondition && <p className={styles.note}>Only if {openCondition}.</p>}
      {numbers.length > 0 && (
        <p className={styles.note}>
          <strong>{ladderInWords(task)}</strong>
          <br />
          The more you already have when the quest begins, the higher the number.
        </p>
      )}
      <StoryText text={story} />
      {price.length > 0 && <Price price={price} />}
      {action?.kind === "factionAction" && faction && <ActionPrice action={action} faction={faction} />}
      {failsWhen.map((sentence) => (
        <p key={sentence} className={styles.note}>
          {sentence}.
        </p>
      ))}
    </>
  );
}

const StoryText = ({ text }: { text?: Text }) =>
  text ? (
    <p className={styles.story}>
      <GameText text={text} />
    </p>
  ) : null;

const nameless: Partial<Record<QuestPrice["what"], string>> = { hero: "Hero", units: "Unit" };

/** What one has no longer when the task is done. */
function Price({ price }: { price: QuestPrice[] }) {
  const [{ era }] = useMyGame();
  return (
    <div className={styles.note}>
      You give away:
      {price.map(({ what, of, amount }, index) => (
        <div key={index}>
          <strong>
            {amount && numberOf(amount, era)} {of ? <ThingLink thing={of} /> : nameless[what]}
          </strong>
          {amount && valueInEra(amount, era) !== undefined && ` in Era\u00a0${era}`}
          <AllValues amount={amount} />
        </div>
      ))}
    </div>
  );
}

/** What the action of a task costs each time, and from when on it can be used. */
function ActionPrice({ action, faction }: { action: Ref; faction: Ref }) {
  const answer = useExtra<MajorFactionAnswer>(`/factions/${encodeURIComponent(faction.key)}`);
  const found = answer?.actions.find(({ ref }) => ref.key === action.key);
  const opened = answer?.gauges.flatMap(({ name, unit, steps }) =>
    steps.filter(({ opens }) => opens.some(({ key }) => key === action.key)).map(({ at }) => `opens at ${numberInWords(at)} ${unit ?? name}`),
  );
  // The line keeps its height until the price is there.
  return <p className={styles.note}>{found ? [`Each time ${actionPrice(found)}`, ...(opened ?? []), actionWait(found)].filter(Boolean).join(", ") : "\u00a0"}</p>;
}

function Failure({ task: { ifItFails, failsWhen }, quest }: { task: QuestTask; quest: QuestAnswer }) {
  if (!ifItFails) return null;
  const isSame = ifItFails.quest.key === quest.ref.key;
  return (
    <>
      {failsWhen.length === 0 && !quest.endsWhen.some(({ failed }) => failed) && (
        <p className={styles.note}>
          What makes it fail: <NotKnown />
        </p>
      )}
      <p className={styles.note}>
        If it fails:{" "}
        {isSame ? "the same step comes again" : <StepLink stop={ifItFails}>{inSentence(stopInWords(ifItFails, quest.place))}</StepLink>}
      </p>
    </>
  );
}

interface NextProps {
  task: QuestTask;
  quest: QuestAnswer;
  story?: QuestStoryAnswer;
  /** The other tasks of the answer lead somewhere else. */
  isOneOfSeveral?: true;
}

function Next({ task, quest, story, isOneOfSeveral }: NextProps) {
  const { leadsTo, last, atOnce, onlyIf } = task;
  if (last && quest.place) {
    // It decides here, so it does not wait in the fold with the conditions of the others.
    const condition = isOneOfSeveral && onlyIf.length > 0 && `If ${anyOf(onlyIf)}`;
    return (
      <p className={styles.next}>
        {condition && <span className="muted">{condition}: </span>}
        <strong>{condition ? "the story ends here" : "The story ends here"}</strong>
      </p>
    );
  }
  if (!leadsTo) return null;
  const isNextPart = leadsTo.quest.name === quest.ref.name && !leadsTo.place;
  return (
    <>
      {atOnce && <NextTask story={story} quest={leadsTo.quest} />}
      <p className={styles.next}>
        Leads to <StepLink stop={leadsTo}>{isNextPart ? "the next part" : inSentence(stopInWords(leadsTo, quest.place))}</StepLink>
      </p>
    </>
  );
}

/** Where the answer has no task, the one of the next step says what is coming, if there is only one. */
function NextTask({ story, quest }: { story?: QuestStoryAnswer; quest: Ref }): ReactNode {
  const next = story && flatSteps(story).find((step) => step.quest.key === quest.key);
  const tasks = next?.answers.flatMap((answer) => answer.tasks) ?? [];
  const [task] = tasks;
  if (tasks.length !== 1 || !task.objective) return null;
  return (
    <p className={styles.note}>
      Next: <GameText text={task.objective} />
    </p>
  );
}
