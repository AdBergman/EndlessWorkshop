import { use, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { Emblem } from "@/game/Emblem";
import type { EventsAnswer } from "@/game/eventTypes";
import { useExtra, useExtraOrFailure } from "@/game/load";
import type { QuestAnswer, QuestRow, QuestsAnswer, QuestStop, QuestStoryAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { Side, SideButton } from "@/parts/Side";
import board from "@/parts/Side.module.css";
import { useKept } from "@/parts/useKept";
import { useMedia } from "@/parts/useMedia";
import { eventsAddress, isBook, kindAddress, storyPath, type QuestState, type StoryState } from "./addresses";
import { groups, questsOf, stepInWords, type GroupOfQuests } from "./groups";
import { ListContext, overPage } from "./listState";
import { QuestSearch } from "./QuestSearch";
import { StepLink } from "./StepLink";
import { StoryChapters } from "./StoryChapters";
import { StoryLink } from "./StoryLink";
import styles from "./QuestList.module.css";

/** Opens and closes the list: over it, and where that is closed at the same place, on every page. */
export function ListButton() {
  const { isOpen, toggle } = use(ListContext);
  return <SideButton name="Contents" opens="quest-list" isOpen={isOpen} onPress={toggle} />;
}

interface WithQuestListProps {
  /** The page has the button in a title line of its own while the list is closed. */
  hasTitleLine: boolean;
  children: ReactNode;
}

/** A page with all stories and all other quests at its left, or over it in a small window. Closed, the list is gone, also on the next visit. */
export function WithQuestList({ hasTitleLine, children }: WithQuestListProps) {
  const isSmall = useMedia(overPage);
  const [isKeptOpen, keepOpen] = useKept("questListOpen", isNotFalse);
  const [isOver, setOver] = useState(false);
  const isBeside = !isSmall && isKeptOpen;
  const toggle = () => (isSmall ? setOver(true) : keepOpen(() => !isKeptOpen));
  return (
    <ListContext value={{ isOpen: isBeside || (isSmall && isOver), isBeside, toggle }}>
      <div className={`${board.board} ${styles.board}`}>
        {isBeside && (
          <Side id="quest-list" label="Contents" head={<ListButton />} onClose={toggle}>
            <div className={styles.list}>
              <QuestSearch />
              <Contents />
            </div>
          </Side>
        )}
        {!isBeside && !isSmall && !hasTitleLine && (
          <div className={styles.closed}>
            <ListButton />
          </div>
        )}
        {isSmall && isOver && (
          <OverThePage onClose={() => setOver(false)}>
            <Contents />
          </OverThePage>
        )}
        <div className={`${board.list} ${styles.rest}`}>{children}</div>
      </div>
    </ListContext>
  );
}

const isNotFalse = (kept: unknown) => kept !== false;

function OverThePage({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} id="quest-list" aria-label="Contents" className={`${styles.list} ${styles.over}`} closedby="any" onClose={onClose}>
      <button onClick={close}>Close</button>
      {/* A press on a link in it closes it. */}
      <div onClick={({ target }) => (target as Element).closest("a") && close()}>{children}</div>
    </dialog>
  );
}

/** What the page is about, as far as its address, the link that was followed and the answers say. */
function useHere() {
  const { key, "*": rest = "" } = useParams();
  const [params] = useSearchParams();
  const state = useLocation().state as (Partial<QuestState> & Partial<StoryState>) | null;
  const isEvent = key === "events";
  const { answer: quest, hasFailed } = useExtraOrFailure<QuestAnswer>(key && !isEvent ? `/quests/${encodeURIComponent(key)}` : undefined);
  const known = state?.quest?.key === key ? (state as QuestStop) : undefined;
  const stop: QuestStop | undefined = quest ? { quest: quest.ref, place: quest.place } : known;
  const storyKey = key ? stop?.place?.faction.key : !params.has("kind") && (params.get("faction") ?? undefined);
  const group = groups.find(({ id, of }) => (key ? quest?.group && of.includes(quest.group) : id === params.get("kind")));
  // The list of all quests is much larger than a page or a story, so it comes after them.
  const { answer: story, hasFailed: isWithoutStory } = useExtraOrFailure<QuestStoryAnswer>(storyKey ? storyPath(storyKey) : undefined);
  const isWaiting = (key && !isEvent && !quest && !hasFailed) || (storyKey && !story && !isWithoutStory);
  return {
    stop,
    event: isEvent ? rest.split("/")[0] : undefined,
    group,
    story,
    /** Whose story it is, as soon as anybody has said its name. */
    faction: story?.faction ?? stop?.place?.faction ?? (storyKey === state?.faction?.key ? state?.faction : undefined),
    isMap: !key,
    /** A book takes the address along with its reader. */
    first: isBook(params) && state?.reading ? state.reading.from : stop,
    quests: useExtra<QuestsAnswer>(isWaiting ? undefined : "/quests"),
  };
}

function Contents() {
  const { stop, first, event, group, story, faction, isMap, quests } = useHere();
  const events = useExtra<EventsAnswer>(event !== undefined ? "/events" : undefined)?.events;
  const factions = quests?.stories.map((one) => one.faction) ?? (faction ? [faction] : []);
  const isAll = isMap && !faction && !group;
  const all = quests && quests.stories.reduce((sum, one) => sum + one.quests, quests.others.length);
  return (
    <>
      <nav aria-label="Stories">
        <ul>
          <li>
            <Link to="/quests" aria-current={isAll ? "page" : undefined}>
              <span>All quests</span> <small>{all}</small>
            </Link>
          </li>
        </ul>
        <h2>Stories</h2>
        <ul>
          {factions.map((one) => (
            <li key={one.key}>
              <StoryLink
                faction={one}
                quest={!isMap && one.key === faction?.key ? stop?.quest : undefined}
                aria-current={one.key === faction?.key ? (isMap ? "page" : "true") : undefined}
              >
                <span className={styles.emblem}>
                  <Emblem faction={one} />
                </span>
                <span>{one.name}</span>
              </StoryLink>
              {one.key === faction?.key && story && <StoryChapters story={story} first={first} isMap={isMap} />}
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Other quests">
        <h2>Other quests</h2>
        <ul>
          {groups.map((one) => {
            const ofGroup = quests && questsOf(one, quests.others);
            if (ofGroup?.length === 0) return null;
            const isHere = one === group;
            return (
              <li key={one.id}>
                <Link to={kindAddress(one.id)} aria-current={isHere ? (isMap ? "page" : "true") : undefined}>
                  <span>{one.name}</span> <small>{ofGroup?.length}</small>
                </Link>
                {isHere && !isMap && ofGroup && <Names of={one} quests={ofGroup} here={stop?.quest} />}
              </li>
            );
          })}
          <li>
            <Link to={eventsAddress(isMap ? faction : undefined)} aria-current={event !== undefined ? "true" : undefined}>
              <span>Events</span> <small>{events?.length}</small>
            </Link>
            {events && (
              <ul className={styles.names}>
                {events.map(({ ref }) => (
                  <li key={ref.key}>
                    <StepLink stop={{ quest: ref }} aria-current={ref.key === event ? "page" : undefined}>
                      {ref.name}
                    </StepLink>
                  </li>
                ))}
              </ul>
            )}
          </li>
        </ul>
      </nav>
    </>
  );
}

/** The quests of the kind that is open, so that the reader can go on with the next one. */
const Names = ({ of: { name }, quests, here }: { of: GroupOfQuests; quests: QuestRow[]; here?: Ref }) => (
  <ul aria-label={name} className={styles.names}>
    {quests.map((quest) => (
      <li key={quest.ref.key}>
        <StepLink stop={{ quest: quest.ref }} aria-current={quest.ref.key === here?.key ? "page" : undefined}>
          <span>{quest.ref.name}</span> <small>{stepInWords(quest, quests)}</small>
        </StepLink>
      </li>
    ))}
  </ul>
);
