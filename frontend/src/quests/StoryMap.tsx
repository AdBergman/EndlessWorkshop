import type { QuestPlace, QuestRoad, QuestStep } from "@/game/questTypes";
import { anyOf } from "@/game/words";
import { AnswerRow } from "./AnswerRow";
import { earlyEndsOf, endingsOf, type ChapterHead } from "./chapters";
import { bringsNothing, hasOwn, linesOf, rowsOf } from "./gives";
import { Beside, Brings, Row } from "./Row";
import { StepLink } from "./StepLink";
import { taskInWords } from "./tasks";
import { eitherChoice, inSentence, placeInWords, roadInWords, sameOfAll, stepSeenFrom, stopInWords, waitInWords } from "./words";
import table from "./Row.module.css";
import styles from "./StoryMap.module.css";

interface StoryMapProps {
  steps: QuestStep[];
  heads: Map<string, ChapterHead>;
  /** These steps are a road that meets the others again. */
  meets?: boolean;
  /** They stand below something else, so their chapters have smaller titles. */
  isRoad?: true;
  /** What leads onto this road: "if you chose Search in step 1". */
  onlyIf?: string;
}

/** Steps one below the other, also those of the roads where the story parts: everything of a kind stands in one column. */
export function StoryMap({ steps, heads, meets = false, isRoad, onlyIf }: StoryMapProps) {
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
          onlyIf={index === 0 ? onlyIf : undefined}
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

function Step({ step, before, next, heads, meets, isRoad, onlyIf }: StepProps) {
  const { quest, place, answers, roads, comes, canBeSkipped } = step;
  const head = heads.get(quest.key);
  // With nothing to choose the column of the choices is free, and the step begins in it.
  const isOneLine = answers.length < 2 && !answers[0]?.word && !(onlyIf && !head) && !comes && !canBeSkipped;
  const goesOn = roads.some(({ steps }) => steps.length > 0) || !!next || meets;
  return (
    <li>
      {head && (
        <h2 id={head.id} tabIndex={-1}>
          <span className="muted">Chapter {head.number}</span> {head.name}{" "}
          {isRoad && place.after.length > 0 && <span>{onlyIf ?? roadInWords(place)}</span>}
        </h2>
      )}
      <div className={isOneLine ? `${styles.step} ${styles.oneLine}` : styles.step}>
        {/* A road to the end is long, and the next one begins far below the title of its chapter. */}
        <StepLine step={step} onlyIf={head ? undefined : onlyIf} isFar={!meets} />
        {comes && <p>{waitInWords(comes)}.</p>}
        {canBeSkipped && <p>{skippedInWords(step, before)}</p>}
        <Answers step={step} goesOn={goesOn} meets={!!next || meets} />
      </div>
      {roads.length > 0 && <Roads from={place} roads={roads} heads={heads} meets={!!next || meets} />}
      {roads.length > 0 && next && (
        <p className={styles.sign}>
          {roads.length === 2 ? "Both" : `All ${roads.length}`} paths lead on to {inSentence(placeInWords(next.place))}.
        </p>
      )}
      {!goesOn && answers.length > 0 && <End step={step} />}
    </li>
  );
}

/** "Step 2, if you chose Search in step 1". It leads to the quest. Who only hears it is told the chapter and the road too. */
function StepLine({ step, onlyIf, isFar }: { step: QuestStep; onlyIf?: string; isFar: boolean }) {
  const { place, quest } = step;
  const road = roadInWords(place);
  return (
    <h3>
      <StepLink stop={step} id={quest.key}>
        <span className={onlyIf && isFar ? undefined : "heard"}>Chapter {place.chapter},</span>{" "}
        {onlyIf && isFar ? "step" : "Step"} {place.step}
        {onlyIf ? `, ${onlyIf}` : road && <span className="heard">, {road}</span>}
      </StepLink>
    </h3>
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

/** A row for each answer. What all of them bring stands once, beside them. */
function Answers({ step, goesOn, meets }: { step: QuestStep; goesOn: boolean; meets: boolean }) {
  const { answers, roads } = step;
  const { always, rows } = rowsOf(answers);
  // Where it ends for all, the sign below says it.
  const lines = goesOn ? rows : rows.map((ofAnswer) => ofAnswer.map((line) => ({ ...line, ends: undefined })));
  const isEmpty = !hasOwn(lines);
  const isShared = answers.length > 1 && (isEmpty || !bringsNothing(always));
  const choices = answers.map(({ word }, index) => {
    const road = roads.find(({ after }) => after.some((one) => one === word));
    return (
      <AnswerRow
        key={index}
        step={step}
        word={word}
        lines={lines[index]}
        before={isShared ? "Also" : undefined}
        nothing={answers.length === 1 ? "No reward" : undefined}
        later={
          road && (
            <>
              <EarlyEnds road={road} />
              {!meets && <Endings road={road} roads={roads} />}
            </>
          )
        }
      />
    );
  });
  return (
    <div className={`${table.list} ${styles.answers}`}>
      {isShared && isEmpty ? (
        <Beside rewards={<Brings line={always} before={eitherChoice(answers)} nothing="No reward" />}>
          <ul>{choices}</ul>
        </Beside>
      ) : (
        <ul>
          {isShared && <Row lines={[{ ...always, before: eitherChoice(answers) }]} />}
          {choices}
        </ul>
      )}
    </div>
  );
}

interface RoadsProps extends Pick<StoryMapProps, "heads" | "meets"> {
  /** The step that asks which one to take. */
  from: QuestPlace;
  roads: QuestRoad[];
}

/** One below the other, each up to where they meet or to its end. */
export const Roads = ({ from, roads, heads, meets = false }: RoadsProps) => (
  <div className={styles.roads}>
    {roads.map(({ after, steps }) => {
      const words = anyOf(after);
      if (steps.length > 0) {
        return (
          <section key={words} aria-label={`After ${words}`}>
            <StoryMap
              steps={steps}
              heads={heads}
              meets={meets}
              isRoad
              onlyIf={`if you chose ${words} in ${stepSeenFrom(from, steps[0].place)}`}
            />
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
      <p>At the end of this path:</p>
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
    <p key={end} className={styles.endings}>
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
