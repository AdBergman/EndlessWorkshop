import type { CSSProperties, ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { titleId, usePlaceOfAddress } from "@/app/place";
import { Answer } from "@/game/Answer";
import { GameText } from "@/game/GameText";
import { useAnswer, useExtra } from "@/game/load";
import type { QuestAnswer, QuestGroup, QuestPlace, QuestStop, QuestStoryAnswer } from "@/game/questTypes";
import { useKept } from "@/parts/useKept";
import { phone, useMedia } from "@/parts/useMedia";
import { bookAddress, isBook, type QuestState } from "./addresses";
import { AnswerCard } from "./AnswerCard";
import { Book } from "./Book";
import { flatSteps, headsOf, nextStanceChoice } from "./chapters";
import { GroupNav } from "./GroupNav";
import { QuestSeo } from "./QuestSeo";
import { StepLink } from "./StepLink";
import { Roads } from "./StoryMap";
import { StoryNav } from "./StoryNav";
import { inSentence, ownersInWords, placeInWords, roadInWords, sameOfAll, speakerInWords, stopInWords, waitInWords } from "./words";
import foldBox from "./foldBox.module.css";
import styles from "./QuestPage.module.css";

const kinds: Partial<Record<QuestGroup, string>> = {
  awakening: "Awakening Quest",
  curiosity: "World Quest",
  hero: "World Quest",
  tutorial: "Tutorial",
  village: "Pacification Quest",
};

/** Everything about one quest: its answers, or what is said in it and after it. */
export function QuestPage({ questKey }: { questKey: string }) {
  const [params] = useSearchParams();
  // What the link that was followed knows already. Links from elsewhere, and other steps of the browser, say nothing.
  const state = useLocation().state as QuestState | null;
  const known = state?.quest?.key === questKey ? state : undefined;
  // The address of a book goes along with its reader, and the page stays that of its first quest.
  const stop = isBook(params) && known?.reading ? known.reading.from : known;
  const path = `/quests/${encodeURIComponent(stop?.quest.key ?? questKey)}`;
  return (
    <main className={`page ${styles.page}`}>
      <Answer
        key={path}
        of="quest"
        failed={(tryAgain, { status }) => (
          <Frame stop={stop}>
            {status === 404 ? (
              <p role="alert">
                No quest has this address. <Link to="/quests">All quests</Link>
              </p>
            ) : (
              <p role="alert">
                The quest could not be loaded. <button onClick={tryAgain}>Try again</button>
              </p>
            )}
          </Frame>
        )}
      >
        <LoadedQuest path={path} stop={stop} />
      </Answer>
    </main>
  );
}

function LoadedQuest({ path, stop }: { path: string; stop?: QuestStop }) {
  const quest = useAnswer<QuestAnswer>(path);
  const [params] = useSearchParams();
  const state = useLocation().state as QuestState | null;
  usePlaceOfAddress(!!quest);
  if (!quest) {
    return (
      <Frame stop={stop}>
        <p role="status" className={styles.loading}>
          Loading quest
        </p>
        <div className={styles.waiting} />
      </Frame>
    );
  }
  const from = { quest: quest.ref, place: quest.place };
  return (
    <Frame stop={from} quest={quest}>
      {isBook(params) ? <Book from={from} reading={state?.reading ?? { from, picked: {} }} /> : <Answers quest={quest} />}
    </Frame>
  );
}

interface FrameProps {
  /** Undefined while nothing is known about the quest. */
  stop?: QuestStop;
  quest?: QuestAnswer;
  children: ReactNode;
}

/** The way around the quest, and its head. They are there before the answers, and stay when those cannot be loaded. */
function Frame({ stop, quest, children }: FrameProps) {
  const isPhone = useMedia(phone);
  const [params] = useSearchParams();
  const { pathname, state } = useLocation();
  const isDialogue = isBook(params);
  const place = stop?.place;
  const story = useStory(place);
  const [first] = story?.steps ?? [];
  return (
    <>
      {stop && place ? <StoryNav faction={place.faction} story={story} here={stop} /> : <GroupNav quest={quest} />}
      <article>
        {quest && !isDialogue && <QuestSeo quest={quest} />}
        {quest && !quest.reachable && <p className={styles.gone}>No player can reach this quest any more.</p>}
        <header className={styles.head}>
          <div>
            <p className="kicker">{place ? placeLine(place, isPhone) : kindLine(quest)}</p>
            <h1 id={titleId} tabIndex={-1}>
              {stop?.quest.name ?? "Quest"}
            </h1>
          </div>
          {quest && (
            <nav aria-label="Parts of the quest" className={styles.parts}>
              {/* In a book they are those of the quest that it has come to. */}
              <Link to={pathname} state={withoutReading(state)} replace={!isDialogue} aria-current={isDialogue ? undefined : "page"}>
                Objectives
              </Link>
              <Link to={{ search: "?mode=lore" }} state={isDialogue ? state : withoutReading(state)} replace={isDialogue} aria-current={isDialogue ? "page" : undefined}>
                Dialogue
              </Link>
            </nav>
          )}
        </header>
        {/* On a phone the answers go first: they are what somebody with two buttons in front of him came for. */}
        {!isPhone && quest && !isDialogue && <Said quest={quest} />}
        {isDialogue && first && first.quest.key !== stop?.quest.key && (
          <p className={styles.beginning}>
            <Link to={bookAddress(first.quest)} state={{ quest: first.quest, place: first.place } satisfies QuestState}>
              Read it from the beginning
            </Link>
          </p>
        )}
        {children}
        {isPhone && quest && !isDialogue && <Said quest={quest} />}
      </article>
    </>
  );
}

/** What the next page is told: the quest of this address, without what was read. */
const withoutReading = (state: QuestState | null) => state && { quest: state.quest, place: state.place };

const useStory = (place: QuestPlace | undefined) =>
  useExtra<QuestStoryAnswer>(place && `/quests/stories/${encodeURIComponent(place.faction.key)}`);

/** On a phone the faction stands in the line above. */
const placeLine = (place: QuestPlace, isPhone: boolean) =>
  [!isPhone && place.faction.name, `Chapter ${place.chapter}`, `Step ${place.step}`, roadInWords(place)].filter(Boolean).join(" · ");

const kindLine = (quest: QuestAnswer | undefined) =>
  [(quest?.group && kinds[quest.group]) ?? "Quest", quest?.minorFaction?.name].filter(Boolean).join(" · ");

/** What somebody says when the buttons appear: who has the game open sees that it is this window. Or what the chapter is about. */
function Said({ quest: { question, text } }: { quest: QuestAnswer }) {
  if (question.length === 0) {
    return text ? (
      <p className={styles.about}>
        <GameText text={text} />
      </p>
    ) : null;
  }
  return question.map((page, index) => (
    <blockquote key={index} className={styles.said}>
      “<GameText text={page.text} />” <cite>{speakerInWords(page)}</cite>
    </blockquote>
  ));
}

function Answers({ quest }: { quest: QuestAnswer }) {
  const { answers, place, comes, endsWhen, group } = quest;
  const story = useStory(place);
  const outcomes = answers.flatMap(({ tasks, gives }) => (gives ? [gives] : tasks.flatMap(({ gives }) => gives ?? [])));
  const pacifies = outcomes.length > 0 && outcomes.every(({ shown }) => shown.some(({ sort }) => sort === "pacification"));
  const again = story && nextStanceChoice(story, quest);
  const isOne = answers.flatMap(({ tasks }) => tasks).length === 1;
  return (
    <>
      <div className={styles.answers} style={{ "--answers": answers.length } as CSSProperties}>
        {answers.map((answer, index) => (
          <AnswerCard key={index} quest={quest} answer={answer} story={story} pacifies={pacifies} />
        ))}
      </div>
      <div className={styles.facts}>
        <Meets quest={quest} />
        {again && (
          <p>
            You choose your stance again in <StepLink stop={again}>{inSentence(placeInWords(again.place))}</StepLink>.
          </p>
        )}
        {pacifies && <p>{isOne ? "It" : "Each of them"} also pacifies the minor faction that gives the quest.</p>}
        {comes && <p>{waitInWords(comes)}.</p>}
        {endsWhen.map(({ failed, text }) => (
          <p key={text}>
            <strong>{failed ? "Fails when:" : "Cancelled when:"}</strong> {text}.
          </p>
        ))}
        {group && !place && (
          <p>
            <strong>Who can get it:</strong> {ownersInWords(quest)}
          </p>
        )}
      </div>
      {story && <RoadsFold quest={quest} story={story} />}
    </>
  );
}

/** What comes after each answer, with the rows of the map. Where the roads part for long it names much of what comes, so it opens on a press. */
function RoadsFold({ quest: { ref, meets }, story }: { quest: QuestAnswer; story: QuestStoryAnswer }) {
  const [isOpen, keep] = useKept("questRoads", isTrue);
  const roads = flatSteps(story).find((step) => step.quest.key === ref.key)?.roads ?? [];
  if (roads.length === 0) return null;
  const heads = headsOf([...story.steps, ...story.afterFailure.flatMap(({ steps }) => steps)]);
  return (
    <details
      className={`${foldBox.fold} ${styles.roads}`}
      open={!!meets || isOpen}
      onToggle={({ currentTarget: { open } }) => !meets && open !== isOpen && keep(() => open)}
    >
      <summary>{meets ? "What comes in between" : "Where each road goes"}</summary>
      <Roads roads={roads} heads={heads} meets={!!meets} />
    </details>
  );
}

const isTrue = (kept: unknown) => kept === true;

/** Whether it matters later which answer is given. */
function Meets({ quest: { answers, meets, place } }: { quest: QuestAnswer }) {
  if (!meets || answers.length < 2) return null;
  const isNext = sameOfAll(answers.flatMap(({ tasks }) => tasks), ({ leadsTo }) => leadsTo?.quest.key) === meets.quest.key;
  const all = answers.length === 2 ? "Both" : `All ${answers.length}`;
  if (isNext) return <p>{all} answers lead to the same step.</p>;
  return (
    <p>
      {all} roads meet again in <StepLink stop={meets}>{inSentence(stopInWords(meets, place))}</StepLink>.
    </p>
  );
}
