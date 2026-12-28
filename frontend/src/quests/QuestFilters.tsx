import { useLocation, useNavigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import type { EventsAnswer } from "@/game/eventTypes";
import { useExtra, useExtraOrFailure } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { QuestsAnswer, QuestStoryAnswer } from "@/game/questTypes";
import { countOf } from "@/parts/countOf";
import { Choice, SearchBox, Toolbar } from "@/parts/Toolbar";
import { storyAddress, storyPath, type QuestState, type StoryState } from "./addresses";
import { chosenOf, filtersOf } from "./events";
import styles from "./QuestFilters.module.css";

interface QuestFiltersProps {
  isEvents: boolean;
  isSearching: boolean;
}

/** The line above both tabs. It stays while the list below it changes: somebody is typing in it. */
export function QuestFilters({ isEvents, isSearching }: QuestFiltersProps) {
  const { params, stepState, addressWith } = useAddress();
  const navigate = useNavigate();
  return (
    <Toolbar>
      <SearchBox
        label="Search quests and events"
        example="Words on your screen: a name, an answer, a sentence"
        short="Words you see"
        value={params.get("q") ?? ""}
        // The page stays where it is, and the keyboard in the box.
        onChange={(q) => {
          const state = { ...(stepState as object | null), stays: true } satisfies Partial<QuestState>;
          navigate(addressWith({ q }, ""), { replace: true, state });
        }}
      />
      {/* A search looks at all factions, and at quests and events alike. */}
      {!isSearching && <FactionChoice isStory={!isEvents} />}
      {!isSearching && isEvents && <EventFilters />}
    </Toolbar>
  );
}

/** Whose quests one sees. With a story it opens another one, and elsewhere it is a filter. */
function FactionChoice({ isStory }: { isStory: boolean }) {
  const { params, adjust } = useAddress();
  const navigate = useNavigate();
  const fromLink = (useLocation().state as StoryState | null)?.faction;
  const [{ faction: mine }] = useMyGame();
  const key = params.get("faction");
  // The list of all quests is much larger than a story, so it comes after it.
  const { answer: story, hasFailed } = useExtraOrFailure<QuestStoryAnswer>(isStory && key ? storyPath(key) : undefined);
  const isWaiting = isStory && key && !story && !hasFailed;
  const factions = useExtra<QuestsAnswer>(isWaiting ? undefined : "/quests")?.stories.map(({ faction }) => faction);
  const chosen = [...(factions ?? []), story?.faction, fromLink, mine].find((one) => one?.key === key);
  // Until somebody has said its name.
  if (key && !chosen && !factions) return null;
  return (
    <Choice
      label="Faction"
      all="All factions"
      options={(factions ?? (chosen ? [chosen] : [])).map(({ key, name }) => ({ value: key, name }))}
      value={chosen?.key ?? ""}
      onChange={(key) => {
        const faction = factions?.find((one) => one.key === key);
        if (!isStory) adjust({ faction: key });
        else if (faction) navigate(storyAddress(faction), { state: { faction } satisfies StoryState });
        else navigate("/quests");
      }}
    />
  );
}

function EventFilters() {
  const { params, adjust } = useAddress();
  const events = useExtra<EventsAnswer>("/events")?.events;
  const filters = filtersOf(params);
  const toggle = (name: "stays" | "takes") => adjust({ [name]: filters[name] ? null : "1" });
  return (
    <>
      <span className={styles.filters}>
        <button aria-pressed={filters.stays} onClick={() => toggle("stays")}>
          Gives something that stays
        </button>
        <button aria-pressed={filters.takes} onClick={() => toggle("takes")}>
          Takes something
        </button>
      </span>
      <small className={styles.count} aria-live="polite">
        {events && countOf(chosenOf(events, filters).possible.length, events.length, "events")}
      </small>
    </>
  );
}
