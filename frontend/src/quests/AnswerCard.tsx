import type { ReactNode } from "react";
import type { MajorFactionAnswer } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { NotKnown } from "@/game/NotKnown";
import type { QuestAnswer, QuestAnswerOption, QuestPrice, QuestStoryAnswer, QuestTask } from "@/game/questTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref, Text } from "@/game/types";
import { actionPrice, actionWait, numberInWords, textInWords } from "@/game/words";
import { flatSteps } from "./chapters";
import { KeptFold } from "./KeptFold";
import { AllValues } from "./Outcomes";
import { Rewards } from "./Rewards";
import { StepLink } from "./StepLink";
import { atOnceInWords, groupsOf, ladderInWords, objectiveOf, withHiddenConditions } from "./tasks";
import { anyOf, numberOf, sameOfAll, stopInWords, valueInEra } from "./words";
import styles from "./AnswerCard.module.css";

interface AnswerCardProps {
  quest: QuestAnswer;
  answer: QuestAnswerOption;
  /** Undefined while it is on the way, and outside a story. */
  story?: QuestStoryAnswer;
  /** Every task of the quest pacifies, and the page says it once. */
  pacifies: boolean;
}

/** One of the buttons that the game shows: what then has to be done, what it brings and where it leads. */
export function AnswerCard({ quest, answer: { word, tasks, gives }, story, pacifies }: AnswerCardProps) {
  const faction = quest.place?.faction;
  const groups = groupsOf(tasks);
  const hidden = withHiddenConditions(tasks);
  // What is the same for all tasks stands once, at the end.
  const isNextShared = sameOfAll(tasks, ({ leadsTo, last }) => leadsTo?.quest.key ?? (last && quest.place && "the end")) !== undefined;
  const isFailureShared = sameOfAll(tasks, ({ ifItFails }) => ifItFails?.quest.key) !== undefined;
  const [first] = tasks;
  return (
    <section className={styles.card} aria-label={word}>
      {word && <h2>{word}</h2>}
      {tasks.length === 0 && (
        <p>
          What has to be done: <NotKnown />
        </p>
      )}
      {groups.map(({ says, word: before, onlyIf, tasks }, index) => (
        <div key={index} className={index > 0 ? styles.later : undefined}>
          {index === 0 && <h3 className="kicker">Objective</h3>}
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
            {hidden.map(({ objective, onlyIf }, index) => (
              <li key={index}>
                {hidden.length > 1 && <strong>{textInWords(objective ?? [])}: </strong>}
                {onlyIf.length > 0 ? `only if ${anyOf(onlyIf)}` : "can always come"}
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
  const { atOnce, action, price, numbers, onlyIf, failsWhen } = task;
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
      </p>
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
    <p className={styles.note}>
      You give away:{" "}
      {price.map(({ what, of, amount }, index) => (
        <span key={index}>
          {/* Below one that has a line with its Eras, the next begins a new line. */}
          {index > 0 && !price[index - 1].amount?.by && " · "}
          <strong>
            {amount && numberOf(amount, era)} {of ? <ThingLink thing={of} /> : nameless[what]}
          </strong>
          {amount && valueInEra(amount, era) !== undefined && ` in Era\u00a0${era}`}
          <AllValues amount={amount} />
        </span>
      ))}
    </p>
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
  return <p className={styles.note}>{found ? [`Each time ${actionPrice(found)}`, ...(opened ?? []), actionWait(found)].filter(Boolean).join(" · ") : "\u00a0"}</p>;
}

function Failure({ task: { ifItFails, failsWhen }, quest }: { task: QuestTask; quest: QuestAnswer }) {
  if (!ifItFails) return null;
  return (
    <>
      {failsWhen.length === 0 && !quest.endsWhen.some(({ failed }) => failed) && (
        <p className={styles.note}>
          What makes it fail: <NotKnown />
        </p>
      )}
      <p className={styles.note}>
        If it fails: {ifItFails.quest.key === quest.ref.key ? "the same step comes again" : <StepLink stop={ifItFails}>{stopInWords(ifItFails, quest.place)} ›</StepLink>}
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

function Next({ task: { leadsTo, last, atOnce }, quest, story, isOneOfSeveral }: NextProps) {
  if (last && quest.place) return <p className={styles.next}>{isOneOfSeveral ? "With this task the story ends here." : "The story ends here."}</p>;
  if (!leadsTo) return null;
  return (
    <>
      {atOnce && <NextTask story={story} quest={leadsTo.quest} />}
      <p className={styles.next}>
        <span className="kicker">Leads to</span> <StepLink stop={leadsTo}>{leadsTo.quest.name === quest.ref.name && !leadsTo.place ? "The next part" : stopInWords(leadsTo, quest.place)} ›</StepLink>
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
