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
import { useExplains } from "./ladder";
import { Rewards } from "./Rewards";
import type { Shared } from "./shared";
import { StepLink } from "./StepLink";
import { atOnceInWords, groupsOf, ladderInWords, objectiveOf, oftenInWords, taskInWords, withoutCondition } from "./tasks";
import { inSentence, numberOf, sameOfAll, stopInWords, valueInEra } from "./words";
import styles from "./AnswerColumn.module.css";

interface AnswerColumnProps {
  quest: QuestAnswer;
  answer: QuestAnswerOption;
  /** Undefined while it is on the way, and outside a story. */
  story?: QuestStoryAnswer;
  /** Every task of the quest pacifies, and the page says it once. */
  pacifies: boolean;
  /** What stands above or below all answers. */
  shared: Shared;
}

/** One of the buttons that the game shows: what then has to be done, what it brings and where it leads. */
export function AnswerColumn({ quest, answer, story, pacifies, shared }: AnswerColumnProps) {
  const { word, tasks, gives } = answer;
  const faction = quest.place?.faction;
  const groups = shared.task ? [] : groupsOf(answer);
  const others = withoutCondition(answer);
  // What is the same for all tasks stands once, at the end.
  const nextOf = ({ leadsTo, last }: QuestTask) => leadsTo?.quest.key ?? (last && quest.place && "the end");
  const isNextShared = !shared.leadsTo && sameOfAll(tasks, nextOf) !== undefined;
  const isFailureShared = !shared.task && sameOfAll(tasks, ({ ifItFails }) => ifItFails?.quest.key) !== undefined;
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
      {groups.map(({ says, word: before, tasks }, index) => (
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
                    isStorySaid={task !== first && textOf(task) === textOf(first)}
                    faction={faction}
                    isAnswer={word !== undefined}
                  />
                  {!isFailureShared && <Failure task={task} quest={quest} />}
                  {!isNextShared && !shared.leadsTo && <Next task={task} quest={quest} story={story} />}
                </div>
                {task.gives && <Rewards gives={task.gives} faction={faction} pacifies={pacifies} />}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {others.length > 0 && (
        <KeptFold
          id={`when ${word}`}
          title={`When the game gives the ${others.length > 1 ? "others" : "other one"}`}
          className={styles.when}
        >
          <ul>
            {others.map((task, index) => (
              <li key={index}>
                <strong>{taskInWords(task)}: </strong>
                {task.needs.length > 0 ? `only ${anyOf(task.needs)}` : "can always come"}
              </li>
            ))}
          </ul>
        </KeptFold>
      )}
      {shared.task && !shared.story && <StoryText text={first.story} />}
      {gives && !shared.gives && <Rewards gives={gives} faction={faction} pacifies={pacifies} />}
      {(isNextShared || isFailureShared) && (
        <footer>
          {isFailureShared && <Failure task={first} quest={quest} />}
          {isNextShared && <Next task={first} quest={quest} story={story} />}
        </footer>
      )}
    </section>
  );
}

/** What has to be done, whatever the answer is. */
export const SharedTask = ({ quest, task, story }: { quest: QuestAnswer; task: QuestTask; story: QuestTask["story"] }) => (
  <section className={styles.shared}>
    <h2 className="kicker">What to do</h2>
    <Task task={{ ...task, story }} isStorySaid={false} faction={quest.place?.faction} isAnswer />
    <Failure task={task} quest={quest} />
  </section>
);

const textOf = ({ story }: QuestTask) => textInWords(story ?? []);

interface TaskProps {
  task: QuestTask;
  /** One word before the objective. */
  before?: string;
  /** The task above it has the same sentence of the story. */
  isStorySaid: boolean;
  faction?: Ref;
  /** The quest asks something, and this belongs to one of the answers. */
  isAnswer: boolean;
}

function Task({ task, before, isStorySaid, faction, isAnswer }: TaskProps) {
  const { atOnce, mostOften, territory, action, price, numbers, when, failsWhen, slip } = task;
  const story = isStorySaid ? undefined : task.story;
  const [{ era }] = useMyGame();
  const explains = useExplains();
  const objective = objectiveOf(task, era);
  const condition = when.length > 0 && (
    <p className={styles.note}>
      Only {anyOf(when)}
      {mostOften && `, ${oftenInWords(task)}`}.
    </p>
  );
  if (atOnce) {
    return (
      <>
        <p className={styles.objective}>{atOnceInWords(isAnswer)}</p>
        {condition}
        <StoryText text={story} />
      </>
    );
  }
  return (
    <>
      <p className={styles.objective}>
        {before && <span className={styles.says}>{before} </span>}
        {objective ? <GameText text={objective} /> : <NotKnown />}
        {mostOften && !condition && <small> {oftenInWords(task)}</small>}
      </p>
      {territory && <p className={styles.note}>The Territory is {territory}.</p>}
      {condition}
      {numbers.length > 0 && (
        <p className={styles.note}>
          <strong>{ladderInWords(task)}</strong>
          {explains(task) && (
            <>
              <br />
              The more you already have when the quest begins, the higher the number.
            </>
          )}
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
      {slip && <p className={styles.note}>Its trait comes only to those who have it already. It seems to be a slip of the game.</p>}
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
}

function Next({ task, quest, story }: NextProps) {
  const { leadsTo, last, atOnce } = task;
  if (last && quest.place) {
    return (
      <p className={styles.next}>
        <strong>The story ends here</strong>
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
