import type { ReactNode } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { changed, useAddress, useStep } from "@/app/useAddress";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer, Loading } from "@/game/Answer";
import { useAnswer, useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { QuestsAnswer } from "@/game/questTypes";
import { TakeAlong } from "@/game/TakeAlong";
import { TitleLine } from "@/parts/TitleLine";
import { useLater } from "@/parts/useLater";
import { eventsAddress, storyAddress } from "./addresses";
import { AllEvents } from "./AllEvents";
import { AllQuests } from "./AllQuests";
import { ChooseEra } from "./ChooseEra";
import { count, titleOf } from "./groups";
import { useIsBeside } from "./listState";
import { ListButton, WithQuestList } from "./QuestList";
import { QuestPage } from "./QuestPage";
import { QuestSearch } from "./QuestSearch";
import { RewardsEraContext, useKeptRewardsEra } from "./rewardsEra";
import { StoryPage } from "./StoryPage";
import { useQuestSearch } from "./useQuestSearch";
import styles from "./QuestsPage.module.css";

// One event. Whoever opens it comes from the table of all events, and there it is loaded already.
const loadEventPage = () => import("./EventPage");
// Only for a search, and it comes while the server is looking.
const loadHits = () => import("./Hits");

/** One quest or event, the story of a faction, all events, or all quests. */
export default function QuestsPage() {
  const { key, "*": rest = "" } = useParams();
  const [params] = useSearchParams();
  const [event] = rest.split("/");
  const isEvents = !key && params.get("view") === "events";
  const rewardsEra = useKeptRewardsEra();
  const EventPage = useLater(loadEventPage, isEvents || key === "events")?.EventPage;
  if (key === "events" && !event) return <Navigate to={eventsAddress()} replace />;
  return (
    <main className={`page ${styles.page}`}>
      <RewardsEraContext value={rewardsEra}>
        {isEvents ? (
          <Events />
        ) : (
          <BesideTheList isOne={!!key}>
            {key === "events" && (EventPage ? <EventPage eventKey={event} /> : <Loading of="event" />)}
            {key && key !== "events" && <QuestPage questKey={key} />}
          </BesideTheList>
        )}
      </RewardsEraContext>
    </main>
  );
}

/** One quest or event, or all of them. What stands beside them is the same, and keeps the keyboard. */
function BesideTheList({ isOne, children }: { isOne: boolean; children: ReactNode }) {
  const quests = useQuests();
  // One, and a story, have a title of their own.
  const isTable = !isOne && !quests.story;
  return (
    <WithQuestList hasTitleLine={isTable}>
      {isTable && <TitleOfQuests {...quests} />}
      {isOne ? children : <Quests {...quests} />}
    </WithQuestList>
  );
}

/** What a search finds in both tabs, and the tabs. */
function useBothTabs(isEvents: boolean) {
  const { params, addressWith } = useAddress();
  const navigate = useNavigate();
  const [{ faction: mine }] = useMyGame();
  const faction = params.get("faction");
  const q = params.get("q");
  // The words that all hits are shown for: with other words these are again the best of them.
  const { params: kept, adjust } = useStep();
  const { path, found } = useQuestSearch(q ?? "", faction ?? mine?.key, !!q && kept.get("all") === q);
  const Hits = useLater(loadHits, !!q)?.Hits;
  const whose = faction ? { key: faction } : undefined;
  const clear = () => navigate(addressWith({ q: null }, ""), { replace: true });
  const tabs = {
    label: "Quests and events",
    tabs: [
      { name: "Quests", address: changed(whose ? storyAddress(whose) : "/quests", { q }), current: !isEvents, found: found?.quests.found },
      { name: "Events", address: changed(eventsAddress(whose), { q }), current: isEvents, found: found?.events.found },
    ],
  };
  const results = found ? (
    Hits ? <Hits answer={found} isEvents={isEvents} showAll={() => adjust({ all: q })} onClear={clear} /> : <Loading of="search" />
  ) : (
    path && (
      <Answer key={path} of="search">
        <Asked path={path} />
      </Answer>
    )
  );
  return { tabs, found, results, clear };
}

/** Shows that the search is on its way, and tells the Answer around it when it has failed. */
function Asked({ path }: { path: string }) {
  useAnswer(path);
  return <Loading of="search" />;
}

function Events() {
  const { tabs, found, results } = useBothTabs(true);
  return <AllEvents tabs={tabs} found={found?.events.found} results={results} />;
}

/** All quests, those of a kind, the story of a faction, or what a search finds. */
function useQuests() {
  const { params } = useAddress();
  const search = useBothTabs(false);
  const faction = params.get("faction") ?? undefined;
  const kind = params.get("kind") ?? undefined;
  return { ...search, faction, kind, story: !kind && !search.results ? faction : undefined };
}

type WhichQuests = ReturnType<typeof useQuests>;

/** The parts stand where those of the events do. */
function TitleOfQuests({ tabs, found, faction, kind }: WhichQuests) {
  const isBeside = useIsBeside();
  const quests = useExtra<QuestsAnswer>("/quests");
  return (
    <TitleLine
      title={found ? count(found.quests.found, "quest") : titleOf(quests, kind, faction)}
      isCount
      side={isBeside ? null : <ListButton />}
      tabs={tabs}
      box={
        !isBeside && (
          <div className={styles.search}>
            <QuestSearch />
          </div>
        )
      }
    >
      <div className={styles.whole}>
        <ChooseEra />
        <TakeAlong name="quests" table="Quests" />
      </div>
    </TitleLine>
  );
}

function Quests({ found, results, clear, faction, kind, story }: WhichQuests) {
  // Another story is another page, and begins at its top.
  if (story) return <StoryPage key={story} factionKey={story} />;
  return (
    <>
      <PageSeo {...publicRouteSeo.quests} />
      {results || <AllQuests kind={kind} factionKey={faction} />}
      {found && found.quests.found + found.events.found > 0 && (
        <p className={styles.clear}>
          <button onClick={clear}>Clear the search</button>
        </p>
      )}
    </>
  );
}
