import type { CSSProperties, ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { usePlaceOfAddress } from "@/app/place";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo, titled } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { factionColor } from "@/game/factionColor";
import { useAnswer, useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import { NotKnown } from "@/game/NotKnown";
import type { QuestsAnswer, QuestStep, QuestStoryAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { capitalized } from "@/parts/capitalized";
import { bookAddress, eventsAddress, kindAddress, storyAddress, storyPath, type QuestState, type StoryState } from "./addresses";
import { CanGet, isAmong } from "./canGet";
import { flatSteps, headsOf, withRoads } from "./chapters";
import { Failed } from "./Failed";
import { groups, questsOf } from "./groups";
import { KeptFold } from "./KeptFold";
import { Explains, firstWithNumbers } from "./ladder";
import { PageHead } from "./PageHead";
import { StoryMap } from "./StoryMap";
import { inSentence, placeInWords, startInWords } from "./words";
import styles from "./StoryPage.module.css";

/** The map of a story: every step on every road, with the answers, their tasks and their rewards. */
export function StoryPage({ factionKey }: { factionKey: string }) {
  const path = storyPath(factionKey);
  const fromLink = (useLocation().state as StoryState | null)?.faction;
  const [{ faction: mine }] = useMyGame();
  // Whose story it is stands there before the rest, if anybody has said its name.
  const faction = [fromLink, mine].find((one) => one?.key === factionKey);
  return (
    <Answer
      key={path}
      of="story"
      failed={(tryAgain, { status }) => (
        <Frame faction={faction}>
          <Failed of="story" status={status} tryAgain={tryAgain} />
        </Frame>
      )}
    >
      <LoadedStory path={path} faction={faction} />
    </Answer>
  );
}

function LoadedStory({ path, faction }: { path: string; faction?: Named }) {
  const story = useAnswer<QuestStoryAnswer>(path);
  usePlaceOfAddress(!!story);
  if (!story) {
    return (
      <Frame faction={faction}>
        <p role="status" className="muted">
          Loading story
        </p>
      </Frame>
    );
  }
  return (
    <Frame faction={story.faction} story={story}>
      <PageSeo
        title={titled(`The story of the ${story.faction.name}`)}
        description={publicRouteSeo.quests.description}
        path={storyAddress(story.faction)}
      />
      <div className={styles.titles} aria-hidden="true">
        <span className="kicker">Your answer</span>
        <span className="kicker">What to do</span>
        <span className="kicker">What you get</span>
      </div>
      <Explains value={firstWithNumbers(flatSteps(story).flatMap(({ answers }) => answers))}>
        <CanGet value={isAmong([story.faction])}>
          <StoryMap steps={story.steps} heads={headsOf(story.steps)} />
        </CanGet>
        {story.afterFailure.length > 0 && <AfterFailure story={story} />}
      </Explains>
      <OtherQuests faction={story.faction} />
    </Frame>
  );
}

interface FrameProps {
  /** Undefined while nobody has said whose story it is. */
  faction?: Named;
  story?: QuestStoryAnswer;
  children: ReactNode;
}

/** What is there before the story, and stays when that cannot be loaded. */
const Frame = ({ faction, story, children }: FrameProps) => (
  <article className={styles.story} style={{ "--tone": factionColor(faction) } as CSSProperties}>
    <PageHead name={faction ? `The story of the ${faction.name}` : "Story"} facts={[story && `${capitalized(startInWords(story.starts))}.`]}>
      {story && <ReadIt first={story.steps[0]} />}
    </PageHead>
    {children}
  </article>
);

const ReadIt = ({ first: { quest, place } }: { first: QuestStep }) => (
  <Link className={styles.read} to={bookAddress(quest)} state={{ quest, place } satisfies QuestState}>
    Read it from the beginning
  </Link>
);

/** The roads that only those see who fail. They are apart, because nobody chooses them. */
function AfterFailure({ story }: { story: QuestStoryAnswer }) {
  const { afterFailure } = story;
  const count = afterFailure.flatMap(({ steps }) => withRoads(steps)).length;
  return (
    <KeptFold
      id="after a failure"
      className={styles.failure}
      title={
        <>
          <strong>After a failure</strong> <small>{count === 1 ? "1 quest" : `${count} quests`}, only when a step of the story fails</small>
        </>
      }
    >
      {afterFailure.map(({ of: { quest, place }, steps }) => {
        const failed = flatSteps(story).find((step) => step.quest.key === quest.key);
        const reasons = failed?.answers.flatMap(({ tasks }) => tasks.flatMap(({ failsWhen }) => failsWhen)) ?? [];
        const words = `After a failure of ${place ? inSentence(placeInWords(place)) : quest.name}`;
        return (
          <section key={quest.key} aria-label={words}>
            <p>{words}</p>
            <p className="muted">{reasons.length > 0 ? `${reasons.join(". ")}.` : <>What makes it fail: <NotKnown /></>}</p>
            <CanGet value={isAmong([story.faction])}>
              <StoryMap steps={steps} heads={headsOf(steps, `after-${quest.key}`)} isRoad />
            </CanGet>
          </section>
        );
      })}
    </KeptFold>
  );
}

/** Where the lists of all others begin with those that this faction can get. */
function OtherQuests({ faction }: { faction: Ref }) {
  const others = useExtra<QuestsAnswer>("/quests")?.others;
  return (
    <section aria-labelledby="others" className={styles.others}>
      <h2 id="others">Other quests for the {faction.name}</h2>
      <ul>
        {groups
          .map((group) => ({ ...group, amount: others && questsOf(group, others, faction).length }))
          .filter(({ amount }) => amount !== 0)
          .map(({ id, name, says, amount }) => (
            <li key={id}>
              <Link to={kindAddress(id, faction)}>
                {amount} {name}
              </Link>
              <span>{says}</span>
            </li>
          ))}
        <li>
          <Link to={eventsAddress(faction)}>Events</Link>
          <span>Come by themselves, and ask for an answer</span>
        </li>
      </ul>
    </section>
  );
}
