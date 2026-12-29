import { Fragment, type ReactNode } from "react";
import type { MajorFactionAnswer } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { useExtra } from "@/game/load";
import { NotKnown } from "@/game/NotKnown";
import type { QuestAnswer, QuestAnswerOption, QuestPrice, QuestStoryAnswer, QuestTask } from "@/game/questTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref, Text } from "@/game/types";
import { actionPrice, actionWait, anyOf, numberInWords, textInWords } from "@/game/words";
import { flatSteps } from "./chapters";
import { KeptFold } from "./KeptFold";
import { AllValues } from "./Outcomes";
import { RewardList, Rewards } from "./Rewards";
import { useRewardsEra } from "./rewardsEra";
import { Beside, Label, Titles } from "./Row";
import rows from "./Row.module.css";
import type { Shared } from "./shared";
import { StepLink } from "./StepLink";
import { atOnceInWords, groupsOf, ladderInWords, objectiveOf, oftenInWords, taskInWords, withoutCondition, type TaskGroup } from "./tasks";
import { eitherChoice, inSentence, numberOf, sameOfAll, stopInWords, valueInEra } from "./words";
import styles from "./StepTable.module.css";

interface StepTableProps {
  quest: QuestAnswer;
  /** Undefined while it is on the way, and outside a story. */
  story?: QuestStoryAnswer;
  /** Every task of the quest pacifies, and the page says it once. */
  pacifies: boolean;
  /** What stands once, above all answers. */
  shared: Shared;
}

/** One step in the table of a story: a row for each choice, here with everything that the game says of its objectives and its rewards. */
export function StepTable({ quest, shared, ...props }: StepTableProps) {
  const { task, story, gives, isAll, leadsTo } = shared;
  const faction = quest.place?.faction;
  const isAsked = quest.answers.some(({ word }) => word);
  const either = eitherChoice(quest.answers);
  const rewards = gives && <RewardList {...gives} faction={faction} before={either} />;
  // Nothing else stands in the column of the rewards.
  const isBeside = isAll && leadsTo;
  const answers = (
    <>
      {(task || (gives && !isBeside)) && (
        <section className={rows.row} aria-label={either}>
          <Line reward={!isBeside && rewards}>
            {task && <Task task={{ ...task, story }} isStorySaid={false} faction={faction} isAnswer />}
            {task && <Failure task={task} quest={quest} />}
          </Line>
        </section>
      )}
      {quest.answers.map((answer, index) => (
        <Answer key={index} quest={quest} answer={answer} shared={shared} {...props} />
      ))}
    </>
  );
  return (
    <div className={[rows.list, styles.table, isAsked && styles.asked].filter(Boolean).join(" ")}>
      <Titles of={isAsked ? ["Choice", "Objective", "Reward"] : ["Objective", "Reward"]} />
      {isBeside ? (
        <Beside rewards={rewards}>
          <div>{answers}</div>
        </Beside>
      ) : (
        answers
      )}
    </div>
  );
}

const Line = ({ children, reward }: { children: ReactNode; reward: ReactNode }) => (
  <div className={`${rows.line} ${styles.line}`}>
    <div>{children}</div>
    <div>{reward}</div>
  </div>
);

interface AnswerProps extends StepTableProps {
  answer: QuestAnswerOption;
}

/** One of the buttons that the game shows: what then has to be done, what it brings and where it leads. */
function Answer(props: AnswerProps) {
  const { word, tasks, gives } = props.answer;
  return (
    <section className={word ? `${rows.row} ${rows.withWord}` : rows.row} aria-label={word ?? "Objective"}>
      {/* The only answer has no word. What stands in it still belongs under a heading, for a screen reader. */}
      <h2 className={word ? rows.word : "heard"}>{word ?? "Objective"}</h2>
      <div>{gives || tasks.length === 0 ? <OneReward {...props} /> : <RewardOfEach {...props} />}</div>
    </section>
  );
}

/** All that has to be done, and beside it what every task brings. */
function OneReward(props: AnswerProps) {
  const { tasks, gives } = props.answer;
  const { groups, objective, next, atEnd, nextOfAll } = partsOf(props);
  return (
    <Line reward={<>{gives && <Rewards gives={gives} {...propsOfRewards(props)} />}{nextOfAll}</>}>
      {tasks.length === 0 && <NotKnown />}
      {groups.map((group, index) => (
        <Group key={index} group={group}>
          {(task) => (
            <div>
              {objective(task, group.word)}
              {next(task)}
            </div>
          )}
        </Group>
      ))}
      {atEnd}
    </Line>
  );
}

/** Every task with its own reward beside it. */
function RewardOfEach(props: AnswerProps) {
  const { groups, objective, next, atEnd, nextOfAll } = partsOf(props);
  return (
    <>
      {groups.map((group, index) => (
        <Group key={index} group={group}>
          {(task) => (
            <Line reward={<><Rewards gives={task.gives ?? { shown: [], notShown: [] }} {...propsOfRewards(props)} />{next(task)}</>}>
              {objective(task, group.word)}
            </Line>
          )}
        </Group>
      ))}
      <Line reward={nextOfAll}>{atEnd}</Line>
    </>
  );
}

const Group = ({ group: { says, tasks }, children }: { group: TaskGroup; children: (task: QuestTask) => ReactNode }) => (
  <div className={styles.group}>
    {says && <p className={styles.says}>{says}</p>}
    {tasks.map((task, index) => (
      <Fragment key={index}>{children(task)}</Fragment>
    ))}
  </div>
);

const propsOfRewards = ({ quest, pacifies, shared }: AnswerProps) => ({ faction: quest.place?.faction, pacifies, besides: shared.gives });

/** What stands with each task, and what is the same for all of them: that stands once, at the end. */
function partsOf({ quest, answer, story, shared }: AnswerProps) {
  const { word, tasks } = answer;
  const [first] = tasks;
  const nextOf = ({ leadsTo, last }: QuestTask) => leadsTo?.quest.key ?? (last && quest.place && "the end");
  const isNextShared = sameOfAll(tasks, nextOf) !== undefined;
  const isFailureShared = !shared.task && sameOfAll(tasks, ({ ifItFails }) => ifItFails?.quest.key) !== undefined;
  const nextFor = (task: QuestTask) => !shared.leadsTo && <Next task={task} quest={quest} story={story} />;
  return {
    groups: shared.task ? [] : groupsOf(answer),
    objective: (task: QuestTask, before?: string) => (
      <>
        <Task
          task={task}
          before={before}
          isStorySaid={task !== first && textOf(task) === textOf(first)}
          faction={quest.place?.faction}
          isAnswer={word !== undefined}
        />
        {!isFailureShared && <Failure task={task} quest={quest} />}
      </>
    ),
    next: (task: QuestTask) => !isNextShared && nextFor(task),
    nextOfAll: isNextShared && nextFor(first),
    atEnd: (
      <>
        <OtherConditions word={word} tasks={withoutCondition(answer)} />
        {shared.task && !shared.story && <StoryText text={first.story} />}
        {isFailureShared && <Failure task={first} quest={quest} />}
      </>
    ),
  };
}

/** When the game gives the tasks that say no condition themselves. */
const OtherConditions = ({ word, tasks }: { word?: string; tasks: QuestTask[] }) =>
  tasks.length > 0 && (
    <KeptFold
      id={`when ${word}`}
      title={tasks.length > 1 ? "Conditions of the other objectives" : "Condition of the other objective"}
      className={styles.when}
    >
      <ul>
        {tasks.map((task, index) => (
          <li key={index}>
            <strong>{taskInWords(task)}: </strong>
            {task.needs.length > 0 ? `only ${anyOf(task.needs)}` : "always possible"}
          </li>
        ))}
      </ul>
    </KeptFold>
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
  const [era] = useRewardsEra();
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
        {before ? <span className={styles.says}>{before} </span> : <Label>Objective</Label>}
        {objective ? <GameText text={objective} /> : <NotKnown />}
        {mostOften && !condition && <span className="muted">, {oftenInWords(task)}</span>}
      </p>
      {territory && <p className={styles.note}>Territory: {territory}.</p>}
      {condition}
      {numbers.length > 0 && (
        <p className={styles.note}>
          <strong>{ladderInWords(task)}</strong>, the first that you do not have yet when the quest begins.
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
      {slip && <p className={styles.note}>The trait goes only to players who have it already.</p>}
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
  const [era] = useRewardsEra();
  return (
    <div className={styles.note}>
      Cost:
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
    steps.filter(({ opens }) => opens.some(({ key }) => key === action.key)).map(({ at }) => `unlocks at ${numberInWords(at)} ${unit ?? name}`),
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
          Failure condition: <NotKnown />
        </p>
      )}
      <p className={styles.note}>
        On failure:{" "}
        {isSame ? "the same step again" : <StepLink stop={ifItFails}>{inSentence(stopInWords(ifItFails, quest.place))}</StepLink>}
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
