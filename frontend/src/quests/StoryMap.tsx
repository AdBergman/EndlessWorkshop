import type { QuestRoad, QuestStep } from "@/game/questTypes";
import { anyOf } from "@/game/words";
import { AnswerRow } from "./AnswerRow";
import { earlyEndsOf, endingsOf, type ChapterHead } from "./chapters";
import { bringsNothing, linesOf, rowsOf } from "./gives";
import { Brings, Row } from "./Row";
import { StepLink } from "./StepLink";
import { taskInWords } from "./tasks";
import { inSentence, placeInWords, roadInWords, sameOfAll, stopInWords, waitInWords } from "./words";
import styles from "./StoryMap.module.css";

interface StoryMapProps {
  steps: QuestStep[];
  heads: Map<string, ChapterHead>;
  /** These steps are a road that meets the others again. */
  meets?: boolean;
  /** They stand below something else, so their chapters have smaller titles. */
  isRoad?: true;
  /** The answers that lead onto this road: "Search". */
  after?: string;
}

/** Steps one below the other, also those of the roads where the story parts: everything of a kind stands in one column. */
export function StoryMap({ steps, heads, meets = false, isRoad, after }: StoryMapProps) {
  return (
    <ol className={styles.steps}>
      {steps.map((step, index) => (
        <Step
          key={step.quest.key}
          step={step}
          before={index > 0 ? steps[index - 1] : undefined}
          next={steps.at(index + 1)}
          heads={heads}
          meets={meets}
          isRoad={isRoad}
          after={index === 0 ? after : undefined}
        />
      ))}
    </ol>
  );
}

interface StepProps extends Omit<StoryMapProps, "steps" | "meets"> {
  step: QuestStep;
  before?: QuestStep;
  next?: QuestStep;
  meets: boolean;
}

function Step({ step, before, next, heads, meets, isRoad, after }: StepProps) {
  const { quest, place, answers, roads, comes, canBeSkipped } = step;
  const head = heads.get(quest.key);
  const Title = isRoad ? "h3" : "h2";
  const goesOn = roads.some(({ steps }) => steps.length > 0) || !!next || meets;
  return (
    <li>
      {head && (
        <Title id={head.id} tabIndex={-1}>
          <span className="heard">Chapter</span> <b>{head.number}</b> {head.name}{" "}
          {isRoad && place.after.length > 0 && <small>{roadInWords(place)}</small>}
        </Title>
      )}
      {after && !head && (
        <h3 className={styles.after}>
          <span className="heard">Step</span> <b>{place.step}</b> After {after}{" "}
          {/* A road to the end is long, and the next one begins far below the title of its chapter. */}
          {!meets && <small>chapter {place.chapter}</small>}
        </h3>
      )}
      <div className={styles.step}>
        {!(after && !head) && (
          <span className={styles.number} aria-hidden="true">
            {place.step}
          </span>
        )}
        {comes && <p>{waitInWords(comes)}.</p>}
        {canBeSkipped && <p>{skippedInWords(step, before)}</p>}
        <Answers step={step} goesOn={goesOn} meets={!!next || meets} />
      </div>
      {roads.length > 0 && <Roads roads={roads} heads={heads} meets={!!next || meets} />}
      {roads.length > 0 && next && (
        <p className={styles.sign}>
          {roads.length === 2 ? "Both" : `All ${roads.length}`} roads lead on to {inSentence(placeInWords(next.place))}.
        </p>
      )}
      {!goesOn && answers.length > 0 && <End step={step} />}
    </li>
  );
}

/** Which tasks of the step before lead to a step that others pass by. */
function skippedInWords({ quest, place }: QuestStep, before?: QuestStep): string {
  const all = before?.answers.flatMap(({ tasks }) => tasks) ?? [];
  const leading = all.filter(({ leadsTo }) => leadsTo?.quest.key === quest.key);
  if (!before || leading.length === 0 || leading.length === all.length) return "(this step comes only sometimes)";
  const tasks = [...new Set(leading.map((task) => `“${taskInWords(task)}”`))];
  const step = before.place.chapter === place.chapter ? `step ${before.place.step}` : inSentence(placeInWords(before.place));
  return `Comes only after ${anyOf(tasks)} in ${step}.`;
}

/** A row for each answer, and above them once what all of them bring. */
function Answers({ step, goesOn, meets }: { step: QuestStep; goesOn: boolean; meets: boolean }) {
  const { quest, answers, roads } = step;
  const { always, rows } = rowsOf(answers);
  const nothing = bringsNothing(always) ? "No reward" : "Nothing more";
  return (
    <ul>
      {!bringsNothing(always) && <Row className={styles.always} lines={[{ ...always, objective: <span className="muted">Whatever you do</span> }]} />}
      {answers.map(({ word }, index) => {
        const road = roads.find(({ after }) => after.some((one) => one === word));
        return (
          <AnswerRow
            key={index}
            step={step}
            word={word}
            // Where it ends for all, the sign below says it.
            lines={goesOn ? rows[index] : rows[index].map((line) => ({ ...line, ends: undefined }))}
            nothing={nothing}
            later={
              road && (
                <>
                  <EarlyEnds road={road} />
                  {!meets && <Endings road={road} roads={roads} />}
                </>
              )
            }
            id={index === 0 ? quest.key : undefined}
          />
        );
      })}
    </ul>
  );
}

interface RoadsProps extends Pick<StoryMapProps, "heads" | "meets"> {
  roads: QuestRoad[];
}

/** One below the other, each up to where they meet or to its end. */
export const Roads = ({ roads, heads, meets = false }: RoadsProps) => (
  <div className={styles.roads}>
    {roads.map(({ after, steps }) => {
      const words = anyOf(after);
      if (steps.length > 0) {
        return (
          <section key={words} aria-label={`After ${words}`}>
            <StoryMap steps={steps} heads={heads} meets={meets} isRoad after={words} />
          </section>
        );
      }
      // Where the story ends with the answer, its row says so.
      return (
        meets && (
          <p key={words} className={styles.sign}>
            {words} leads straight on.
          </p>
        )
      );
    })}
  </div>
);

/** What one has at the end of a road that never meets the others: it stands with the answer that leads there. */
export function Endings({ road, roads }: { road: QuestRoad; roads: QuestRoad[] }) {
  const endings = endingsOf(road, roads.filter((other) => other !== road));
  if (endings.length === 0) return null;
  return (
    <div className={styles.endings}>
      <p>At the end of this road:</p>
      <ul>
        {endings.map((gives, index) => (
          <li key={index}>
            {index > 0 && <p>or</p>}
            {linesOf({ tasks: [], gives }).map((line, index) => (
              <Brings key={index} line={line} nothing="No reward" />
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Said where one chooses: later it is too late. */
export const EarlyEnds = ({ road }: { road: QuestRoad }) =>
  earlyEndsOf(road).map((end) => (
    <p key={end} className={`muted ${styles.endings}`}>
      The story can end early {end}.
    </p>
  ));

/** The end of a road. One that begins with a failure can also lead back into the story. */
function End({ step: { answers, place } }: { step: QuestStep }) {
  const tasks = answers.flatMap(({ tasks }) => tasks);
  const [{ leadsTo }] = tasks;
  if (leadsTo && sameOfAll(tasks, (task) => task.leadsTo?.quest.key)) {
    return (
      <p className={styles.sign}>
        Leads on to <StepLink stop={leadsTo}>{inSentence(stopInWords(leadsTo, place))}</StepLink>.
      </p>
    );
  }
  return <p className={styles.sign}>The story ends here.</p>;
}
