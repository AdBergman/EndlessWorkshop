import type { Outcomes, QuestRoad, QuestStep } from "@/game/questTypes";
import { anyOf } from "@/game/words";
import { AnswerRow } from "./AnswerRow";
import { endingsOf, type ChapterHead } from "./chapters";
import { alikeInAll, isEmpty } from "./gives";
import { OutcomeLine } from "./Outcomes";
import { StepLink } from "./StepLink";
import { conditionOf, inSentence, lossesFirst, placeInWords, sameOfAll, stopInWords, waitInWords } from "./words";
import styles from "./StoryMap.module.css";

interface StoryMapProps {
  steps: QuestStep[];
  heads: Map<string, ChapterHead>;
  /** These steps are a road that meets the others again. */
  meets?: boolean;
  /** They stand below something else, so their chapters have smaller titles. */
  isRoad?: true;
}

/** Steps one below the other. Where the story parts, its roads stand side by side as long as there is room. */
export function StoryMap({ steps, heads, meets = false, isRoad }: StoryMapProps) {
  return (
    <ol className={styles.steps}>
      {steps.map((step, index) => (
        <Step key={step.quest.key} step={step} next={steps.at(index + 1)} heads={heads} meets={meets} isRoad={isRoad} />
      ))}
    </ol>
  );
}

interface StepProps extends Omit<StoryMapProps, "steps" | "meets"> {
  step: QuestStep;
  next?: QuestStep;
  meets: boolean;
}

function Step({ step, next, heads, meets, isRoad }: StepProps) {
  const { quest, place, answers, roads, comes, canBeSkipped } = step;
  const head = heads.get(quest.key);
  const Title = isRoad ? "h3" : "h2";
  const goesOn = roads.length > 0 || !!next || meets;
  const { always, besides } = alikeInAll(answers);
  const nothing = isEmpty(always) ? "No reward" : besides.flat().every(isEmpty) ? undefined : "Nothing more";
  return (
    <li>
      {head && (
        <Title id={head.id} tabIndex={-1}>
          <span className="heard">Chapter</span> <b>{head.number}</b> {head.name}
        </Title>
      )}
      <div className={styles.step}>
        <span className={styles.number} aria-hidden="true">
          {place.step}
        </span>
        {comes && <p>{waitInWords(comes)}.</p>}
        {canBeSkipped && <p>(this step comes only sometimes)</p>}
        {!isEmpty(always) && <Always gives={always} />}
        <ul>
          {answers.map((answer, index) => (
            <AnswerRow
              key={index}
              step={step}
              answer={answer}
              gives={besides[index]}
              nothing={nothing}
              id={index === 0 ? quest.key : undefined}
              // The end of a road is said there.
              goesOn={goesOn && !roads.some(({ after, steps }) => steps.length === 0 && after.some((word) => word === answer.word))}
            />
          ))}
        </ul>
      </div>
      {roads.length > 0 && <Roads roads={roads} heads={heads} meets={!!next || meets} />}
      {roads.length > 0 && next && (
        <p className={styles.sign}>
          {roads.length === 2 ? "Both" : `All ${roads.length}`} roads lead on to {inSentence(placeInWords(next.place))}.
        </p>
      )}
      {!goesOn && <End step={step} />}
    </li>
  );
}

/** What no answer and no task changes, said once. */
const Always = ({ gives }: { gives: Outcomes }) => (
  <div className={styles.always}>
    <p>Whatever you do:</p>
    <AllOf gives={gives} />
  </div>
);

const AllOf = ({ gives: { shown, notShown } }: { gives: Outcomes }) => (
  <>
    <Lines outcomes={shown} />
    {notShown.length > 0 && <p>The game does not show this:</p>}
    <Lines outcomes={notShown} />
  </>
);

const Lines = ({ outcomes }: { outcomes: Outcomes["shown"] }) =>
  lossesFirst(outcomes).map((outcome, index) => <OutcomeLine key={index} before={conditionOf(outcome)} outcome={outcome} />);

interface RoadsProps extends Omit<StoryMapProps, "steps" | "isRoad"> {
  roads: QuestRoad[];
}

/** Side by side, each up to where they meet or to its end. */
export const Roads = ({ roads, heads, meets = false }: RoadsProps) => (
  <div className={styles.roads}>
    {roads.map((road) => (
      <Road key={road.after.join()} road={road} others={roads.filter((other) => other !== road)} heads={heads} meets={meets} />
    ))}
  </div>
);

interface RoadProps extends Omit<StoryMapProps, "steps" | "isRoad"> {
  road: QuestRoad;
  others: QuestRoad[];
  meets: boolean;
}

function Road({ road, others, heads, meets }: RoadProps) {
  const words = anyOf(road.after);
  return (
    <section aria-label={`After ${words}`}>
      <p className={styles.after}>
        After <strong>{words}</strong>
      </p>
      {!meets && <Endings road={road} others={others} />}
      {road.steps.length > 0 ? (
        <StoryMap steps={road.steps} heads={heads} meets={meets} isRoad />
      ) : (
        <p className={styles.sign}>{meets ? "Leads straight on." : "The story ends here."}</p>
      )}
    </section>
  );
}

/** What one has at the end of a road that never meets the others. */
export function Endings({ road, others }: { road: QuestRoad; others: QuestRoad[] }) {
  const endings = endingsOf(road, others);
  if (endings.length === 0) return null;
  return (
    <div className={styles.endings}>
      <p>At the end of this road:</p>
      <ul>
        {endings.map((gives, index) => (
          <li key={index}>
            {index > 0 && <p>or</p>}
            {isEmpty(gives) ? "No reward" : <AllOf gives={gives} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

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
