import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { PlaceLink } from "@/app/PlaceLink";
import { titleId, usePartInView, usePlaceOfAddress } from "@/app/place";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { useAnswer, useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import { NotKnown } from "@/game/NotKnown";
import type { QuestsAnswer, QuestStep, QuestStoryAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { Toolbar } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { bookAddress, storyAddress, type QuestState, type StoryState } from "./addresses";
import { ChapterMark } from "./ChapterMark";
import { flatSteps, headsOf, withRoads, type ChapterHead } from "./chapters";
import { GroupFolds } from "./GroupFolds";
import { KeptFold } from "./KeptFold";
import { StoryChoice } from "./StoryChoice";
import { StoryMap } from "./StoryMap";
import { inSentence, placeInWords, startInWords } from "./words";
import foldBox from "./foldBox.module.css";
import styles from "./StoryPage.module.css";

/** The map of a story: every step on every road, with the answers, their tasks and their rewards. */
export function StoryPage({ factionKey }: { factionKey: string }) {
  const path = `/quests/stories/${encodeURIComponent(factionKey)}`;
  const fromLink = (useLocation().state as StoryState | null)?.faction;
  const [{ faction: mine }] = useMyGame();
  // Whose story it is stands there before the rest, if anybody has said its name.
  const faction = [fromLink, mine].find((one) => one?.key === factionKey);
  return (
    <Answer
      key={path}
      of="story"
      failed={(tryAgain, { status }) => (
        <Frame faction={faction} isDone>
          {status === 404 ? (
            <p role="alert">
              No story has this address. <Link to="/quests">All quests</Link>
            </p>
          ) : (
            <p role="alert">
              The story could not be loaded. <button onClick={tryAgain}>Try again</button>
            </p>
          )}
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
  const heads = headsOf(story?.steps ?? []);
  return (
    <>
      <Frame faction={story?.faction ?? faction} isDone={!!story} beside={story && <Chapters heads={[...heads.values()]} first={story.steps[0]} />}>
        {story ? (
          <>
            <PageSeo
              title={`The story of the ${story.faction.name} | ${publicRouteSeo.quests.title}`}
              description={publicRouteSeo.quests.description}
              path={storyAddress(story.faction)}
            />
            <p className="muted">Faction Quest · {startInWords(story.starts)}</p>
            <div className={styles.titles} aria-hidden="true">
              <span className="kicker">Objective</span>
              <span className="kicker">Rewards</span>
            </div>
            <StoryMap steps={story.steps} heads={heads} />
          </>
        ) : (
          <>
            <p role="status" className="muted">
              Loading story
            </p>
            <div className={styles.waiting} />
          </>
        )}
      </Frame>
      {story && <OtherQuests story={story} />}
    </>
  );
}

interface FrameProps {
  /** Undefined while nobody has said whose story it is. */
  faction?: Named;
  /** The story is there, or will not come. Only then the list of the others is asked for: it is much larger. */
  isDone: boolean;
  beside?: ReactNode;
  children: ReactNode;
}

/** What is there before the story, and stays when that cannot be loaded. */
function Frame({ faction, isDone, beside, children }: FrameProps) {
  const others = useExtra<QuestsAnswer>(isDone ? "/quests" : undefined)?.stories.map((story) => story.faction);
  return (
    <>
      {faction && (
        <Toolbar>
          <StoryChoice factions={others ?? [faction]} chosen={faction} />
        </Toolbar>
      )}
      <section aria-labelledby={titleId} className={styles.story}>
        <div className={styles.head}>
          <h2 id={titleId} tabIndex={-1}>
            {faction ? `The story of the ${faction.name}` : "Story"}
          </h2>
          {beside}
        </div>
        {children}
      </section>
    </>
  );
}

/** The numbers of the chapters, and the way into the book. They stay in view, and the one that is read is lit. */
function Chapters({ heads, first: { quest, place } }: { heads: ChapterHead[]; first: QuestStep }) {
  const isPhone = useMedia(phone);
  const inView = usePartInView(heads.map(({ id }) => id));
  const current = heads.find(({ id }) => id === inView)?.number;
  // On several roads a chapter is there more than once. The number leads to the first.
  const firsts = heads.filter(({ number }, index) => heads.findIndex((head) => head.number === number) === index);
  return (
    <nav aria-label="Chapters" className={styles.chapters}>
      {firsts.map(({ id, number }) => (
        <PlaceLink key={id} id={id} aria-current={number === current ? "location" : undefined}>
          <span className={styles.unseen}>Chapter</span> <ChapterMark number={number} />
        </PlaceLink>
      ))}
      <Link className={styles.read} to={bookAddress(quest)} state={{ quest, place } satisfies QuestState} aria-label="Read it from the beginning">
        {isPhone ? "Read ›" : "Read it from the beginning"}
      </Link>
    </nav>
  );
}

/** What does not stand on the roads of the story. */
const OtherQuests = ({ story }: { story: QuestStoryAnswer }) => (
  <section aria-label={`Other quests for the ${story.faction.name}`} className={styles.others}>
    <h2>Other quests for the {story.faction.name}</h2>
    {story.afterFailure.length > 0 && <AfterFailure story={story} />}
    <Answer of="other quests">
      <OutsideStories faction={story.faction} />
    </Answer>
  </section>
);

const OutsideStories = ({ faction }: { faction: Ref }) => <GroupFolds quests={useAnswer<QuestsAnswer>("/quests")?.others} faction={faction} />;

/** The roads that only those see who fail. They are apart, because nobody chooses them. */
function AfterFailure({ story }: { story: QuestStoryAnswer }) {
  const { afterFailure } = story;
  const count = afterFailure.flatMap(({ steps }) => withRoads(steps)).length;
  return (
    <KeptFold
      id="after a failure"
      className={`${foldBox.fold} ${styles.failure}`}
      title={
        <>
          <strong>After a failure</strong> <small>{count} · Only when a step of the story fails</small>
        </>
      }
    >
      {afterFailure.map(({ of: { quest, place }, steps }) => {
          const failed = flatSteps(story).find((step) => step.quest.key === quest.key);
          const reasons = failed?.answers.flatMap(({ tasks }) => tasks.flatMap(({ failsWhen }) => failsWhen)) ?? [];
          const words = `after a failure of ${place ? inSentence(placeInWords(place)) : quest.name}`;
          return (
            <section key={quest.key} aria-label={words}>
              <p>{words}</p>
              <p className="muted">What makes it fail: {reasons.length > 0 ? reasons.join(" · ") : <NotKnown />}</p>
              <StoryMap steps={steps} heads={headsOf(steps, `after-${quest.key}`)} />
            </section>
          );
      })}
    </KeptFold>
  );
}
