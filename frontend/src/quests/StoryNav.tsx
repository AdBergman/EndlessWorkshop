import { FactionDot } from "@/game/FactionDot";
import { useExtra } from "@/game/load";
import type { QuestsAnswer, QuestStep, QuestStoryAnswer, QuestStop } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { textInWords } from "@/game/words";
import { SideNav, small } from "@/parts/SideNav";
import { useMedia } from "@/parts/useMedia";
import { ChapterMark } from "./ChapterMark";
import { chaptersOf, flatSteps, type Chapter } from "./chapters";
import { useQuestInView } from "./partInBook";
import { StepLink } from "./StepLink";
import { StoryLink } from "./StoryLink";
import { anyOf } from "./words";
import styles from "./StoryNav.module.css";

interface StoryNavProps {
  faction: Ref;
  /** Undefined while it is on the way. */
  story?: QuestStoryAnswer;
  /** The quest of the page. In a book it is the one that is being read. */
  here: QuestStop;
}

/** The story around a quest: its chapters, and the steps of the one that is open. */
export function StoryNav({ faction, story, here: first }: StoryNavProps) {
  const isSmall = useMedia(small);
  const steps = story ? flatSteps(story) : [];
  const { key } = useQuestInView([first.quest, ...steps.map(({ quest }) => quest)]);
  const here = steps.find(({ quest }) => quest.key === key) ?? first;
  const { place } = here;
  return (
    <SideNav
      lists={[
        {
          id: "stories",
          label: (
            <>
              <FactionDot faction={faction} />
              {faction.name}
            </>
          ),
          content: (
            <nav aria-label="Stories">
              <StoryLink className={styles.back} faction={faction} quest={here.quest}>
                ← The whole story
              </StoryLink>
              {isSmall && <OtherStories faction={faction} />}
            </nav>
          ),
        },
        {
          id: "story",
          label: place && `Chapter ${place.chapter}, step ${place.step}`,
          content: (
            <nav aria-label={`The story of the ${faction.name}`} className={styles.story}>
              {!isSmall && (
                <p className="kicker" aria-hidden="true">
                  <FactionDot faction={faction} /> {faction.name}
                </p>
              )}
              {story && <Chapters steps={story.steps} here={here} />}
              {story?.afterFailure.map(({ of, steps }) => (
                <section key={of.quest.key} aria-label="After a failure">
                  <p className={styles.road}>after a failure of chapter {of.place?.chapter}, step {of.place?.step}</p>
                  <Chapters steps={steps} here={here} />
                </section>
              ))}
            </nav>
          ),
        },
      ]}
    />
  );
}

/** Only a small window has them here: beside the page they would push the story down. */
function OtherStories({ faction }: { faction: Ref }) {
  const quests = useExtra<QuestsAnswer>("/quests");
  return (
    <ul>
      {quests?.stories.map(({ faction: other }) => (
        <li key={other.key}>
          <StoryLink faction={other} aria-current={other.key === faction.key ? "true" : undefined}>
            <FactionDot faction={other} />
            {other.name}
          </StoryLink>
        </li>
      ))}
    </ul>
  );
}

function Chapters({ steps, here }: { steps: QuestStep[]; here: QuestStop }) {
  return (
    <ol>
      {chaptersOf(steps).map((chapter) => (
        <ChapterItem key={chapter.steps[0].quest.key} chapter={chapter} here={here} />
      ))}
    </ol>
  );
}

function ChapterItem({ chapter: { number, name, after, steps }, here }: { chapter: Chapter; here: QuestStop }) {
  const isOpen = steps.some(({ quest }) => quest.key === here.quest.key);
  const road = steps[0].place.after;
  return (
    <li>
      {after.length > 0 && <p className={styles.road}>after {anyOf(after)}</p>}
      <StepLink stop={steps[0]} className={isOpen ? `${styles.chapter} ${styles.open}` : styles.chapter}>
        <ChapterMark number={number} /> <span>{name}</span>
      </StepLink>
      {isOpen && (
        <ol>
          {steps.map((step) => (
            <li key={step.quest.key}>
              <StepLink stop={step} aria-current={step.quest.key === here.quest.key ? "page" : undefined}>
                <strong>{step.place.step}</strong> <span>{stepInWords(step, road)}</span>
              </StepLink>
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

/** "Hunt Down, Ensnare", "after Punish", or its task where nothing is asked. The road of the chapter stands above it already. */
function stepInWords({ place, answers }: QuestStep, road: string[]): string {
  const words = answers.flatMap(({ word }) => word ?? []).join(", ");
  const after = place.after.join() !== road.join() && `after ${anyOf(place.after)}`;
  return [after, words].filter(Boolean).join(": ") || textInWords(answers[0]?.tasks[0]?.objective ?? []) || "No task";
}
