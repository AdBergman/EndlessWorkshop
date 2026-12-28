import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PlaceLink } from "@/app/PlaceLink";
import { titleId, usePartInView, usePlaceOfAddress } from "@/app/place";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer } from "@/game/Answer";
import { useAnswer, useExtra } from "@/game/load";
import { NotKnown } from "@/game/NotKnown";
import type { QuestsAnswer, QuestStoryAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { Banner } from "@/parts/Banner";
import { Choice, Toolbar } from "@/parts/Toolbar";
import art from "@/parts/art/quests.webp";
import smallArt from "@/parts/art/quests-small.webp";
import { storyAddress, type StoryState } from "./addresses";
import { ChapterMark } from "./ChapterMark";
import { flatSteps, headsOf, type ChapterHead } from "./chapters";
import { KeptFold } from "./KeptFold";
import { StoryMap } from "./StoryMap";
import { inSentence, placeInWords, startInWords } from "./words";
import styles from "./StoryPage.module.css";

/** The map of a story: every step on every road, with the answers, their tasks and their rewards. */
export function StoryPage({ factionKey }: { factionKey: string }) {
  const path = `/quests/stories/${encodeURIComponent(factionKey)}`;
  const known = (useLocation().state as StoryState | null)?.faction;
  const faction = known?.key === factionKey ? known : undefined;
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Chronicles" title="Quests" art={art} smallArt={smallArt} />
      <Answer
        key={path}
        of="story"
        failed={(tryAgain, { status }) => (
          <Frame faction={faction}>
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
    </main>
  );
}

function LoadedStory({ path, faction }: { path: string; faction?: Ref }) {
  const story = useAnswer<QuestStoryAnswer>(path);
  usePlaceOfAddress(!!story);
  const heads = headsOf(story?.steps ?? []);
  return (
    <>
      <Frame faction={story?.faction ?? faction} beside={story && <Chapters heads={[...heads.values()]} />}>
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
      {story && <AfterFailure story={story} />}
    </>
  );
}

interface FrameProps {
  /** Undefined while nobody has said whose story it is. */
  faction?: Ref;
  beside?: ReactNode;
  children: ReactNode;
}

/** What is there before the story, and stays when that cannot be loaded. */
function Frame({ faction, beside, children }: FrameProps) {
  return (
    <>
      {faction && (
        <Toolbar>
          <StoryChoice faction={faction} />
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

function StoryChoice({ faction }: { faction: Ref }) {
  const navigate = useNavigate();
  const others = useExtra<QuestsAnswer>("/quests")?.stories.map((story) => story.faction);
  const factions = others ?? [faction];
  return (
    <Choice
      label="Story"
      options={factions.map(({ key, name }) => ({ value: key, name }))}
      value={faction.key}
      onChange={(key) => {
        const chosen = factions.find((faction) => faction.key === key);
        if (chosen) navigate(storyAddress(chosen), { state: { faction: chosen } satisfies StoryState });
      }}
    />
  );
}

/** The numbers of the chapters. They stay in view, and the one that is read is lit. */
function Chapters({ heads }: { heads: ChapterHead[] }) {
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
    </nav>
  );
}

/** The roads that only those see who fail. They are apart, because nobody chooses them. */
function AfterFailure({ story }: { story: QuestStoryAnswer }) {
  const { afterFailure, faction } = story;
  if (afterFailure.length === 0) return null;
  const count = afterFailure.reduce((sum, road) => sum + road.steps.length, 0);
  return (
    <section aria-label={`Other quests of the ${faction.name}`} className={styles.others}>
      <h2>Other quests of the {faction.name}</h2>
      <KeptFold
        id="after a failure"
        className={styles.fold}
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
    </section>
  );
}
