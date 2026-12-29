import { PlaceLink } from "@/app/PlaceLink";
import { usePartInView } from "@/app/place";
import type { QuestStep, QuestStoryAnswer, QuestStop } from "@/game/questTypes";
import { anyOf } from "@/game/words";
import { chaptersOf, flatSteps, headsOf, type Chapter } from "./chapters";
import { useQuestInView } from "./partInBook";
import { StepLink } from "./StepLink";
import { taskInWords } from "./tasks";
import styles from "./StoryChapters.module.css";

interface StoryChaptersProps {
  story: QuestStoryAnswer;
  /** The quest of the page. In a book it is the one that it begins with. */
  first?: QuestStop;
  /** The page is the map of the story: a chapter leads to its place there. */
  isMap: boolean;
}

/** The chapters of a story in the order of reading. */
export const StoryChapters = ({ story, first, isMap }: StoryChaptersProps) => (
  <div role="group" aria-label={`The story of the ${story.faction.name}`} className={styles.story}>
    {isMap ? <OnMap story={story} /> : <OfQuests story={story} first={first} />}
  </div>
);

function OnMap({ story }: { story: QuestStoryAnswer }) {
  const heads = [...headsOf(story.steps).values()];
  const inView = usePartInView(heads.map(({ id }) => id));
  return (
    <ol>
      {heads.map(({ id, number, name, after }) => (
        <li key={id}>
          <Road after={after} />
          <PlaceLink id={id} className={styles.chapter} aria-current={id === inView ? "location" : undefined}>
            <b>{number}</b> <span>{name}</span>
          </PlaceLink>
        </li>
      ))}
    </ol>
  );
}

function OfQuests({ story, first }: { story: QuestStoryAnswer; first?: QuestStop }) {
  const steps = flatSteps(story).map(({ quest }) => quest);
  const here = useQuestInView([...(first ? [first.quest] : []), ...steps]);
  return (
    <>
      <Chapters steps={story.steps} here={here.key} />
      {story.afterFailure.map(({ of, steps }) => (
        <section key={of.quest.key} aria-label="After a failure">
          <p className={styles.road}>
            after a failure of chapter {of.place?.chapter}, step {of.place?.step}
          </p>
          <Chapters steps={steps} here={here.key} />
        </section>
      ))}
    </>
  );
}

const Chapters = ({ steps, here }: { steps: QuestStep[]; here: string }) => (
  <ol>
    {chaptersOf(steps).map((chapter) => (
      <ChapterItem key={chapter.steps[0].quest.key} chapter={chapter} here={here} />
    ))}
  </ol>
);

function ChapterItem({ chapter: { number, name, after, steps }, here }: { chapter: Chapter; here: string }) {
  const isOpen = steps.some(({ quest }) => quest.key === here);
  const road = steps[0].place.after;
  const isOne = steps.length === 1;
  return (
    <li>
      <Road after={after} />
      <StepLink
        stop={steps[0]}
        className={isOpen ? `${styles.chapter} ${styles.open}` : styles.chapter}
        aria-current={isOpen && isOne ? "page" : undefined}
      >
        <b>{number}</b> <span>{name}</span>
      </StepLink>
      {isOpen && !isOne && (
        <ol>
          {steps.map((step) => (
            <li key={step.quest.key}>
              <StepLink stop={step} aria-current={step.quest.key === here ? "page" : undefined}>
                <b>Step {step.place.step}</b> <span>{stepInWords(step, road)}</span>
              </StepLink>
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

const Road = ({ after }: { after: string[] }) => after.length > 0 && <p className={styles.road}>after {anyOf(after)}</p>;

/** "Hunt Down or Ensnare", "after Punish", or its task where nothing is asked. The road of the chapter stands above it already. */
function stepInWords({ place, answers }: QuestStep, road: string[]): string {
  const words = answers.flatMap(({ word }) => word ?? []);
  const after = place.after.join() !== road.join() && `after ${anyOf(place.after)}`;
  const task = answers.at(0)?.tasks.at(0);
  return [after, words.length > 0 && anyOf(words)].filter(Boolean).join(": ") || (task && taskInWords(task)) || "No objective";
}
