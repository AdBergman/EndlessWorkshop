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
import { Hits } from "./Hits";
import { count, titleOf } from "./groups";
import { useIsBeside } from "./listState";
import { ListButton, WithQuestList } from "./QuestList";
import { QuestPage } from "./QuestPage";
import { QuestSearch } from "./QuestSearch";
import { StoryPage } from "./StoryPage";
import { useQuestSearch } from "./useQuestSearch";
import styles from "./QuestsPage.module.css";

// One event. Whoever opens it comes from the table of all events, and there it is loaded already.
const loadEventPage = () => import("./EventPage");

/** One quest or event, the story of a faction, all events, or all quests. */
export default function QuestsPage() {
  const { key, "*": rest = "" } = useParams();
  const [params] = useSearchParams();
  const [event] = rest.split("/");
  const isEvents = !key && params.get("view") === "events";
  const EventPage = useLater(loadEventPage, isEvents || key === "events")?.EventPage;
  if (key === "events" && !event) return <Navigate to={eventsAddress()} replace />;
  return (
    <main className={`page ${styles.page}`}>
      {isEvents ? (
        <Events />
      ) : (
        <WithQuestList head={!key && <TitleOfQuests />}>
          {!key && <Quests />}
          {key === "events" && (EventPage ? <EventPage eventKey={event} /> : <Loading of="event" />)}
          {key && key !== "events" && <QuestPage questKey={key} />}
        </WithQuestList>
      )}
    </main>
  );
}

/** What a search finds in both tabs, and the tabs. */
function useBothTabs(isEvents: boolean) {
  const { params } = useAddress();
  const [{ faction: mine }] = useMyGame();
  const faction = params.get("faction");
  const q = params.get("q");
  // The words that all hits are shown for: with other words these are again the best of them.
  const { params: kept, adjust } = useStep();
  const { path, found } = useQuestSearch(q ?? "", faction ?? mine?.key, !!q && kept.get("all") === q);
  const whose = faction ? { key: faction } : undefined;
  const tabs = {
    label: "Quests and events",
    tabs: [
      { name: "Quests", address: changed(whose ? storyAddress(whose) : "/quests", { q }), current: !isEvents, found: found?.quests.found },
      { name: "Events", address: changed(eventsAddress(whose), { q }), current: isEvents, found: found?.events.found },
    ],
  };
  const results = found ? (
    <Hits answer={found} isEvents={isEvents} showAll={() => adjust({ all: q })} />
  ) : (
    path && (
      <Answer key={path} of="search">
        <Asked path={path} />
      </Answer>
    )
  );
  return { tabs, found, results };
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

/** It stands over the list too, so the tabs are where those of the events are. A story has a title of its own. */
function TitleOfQuests() {
  const { tabs, found, faction, kind, story } = useQuests();
  const isBeside = useIsBeside();
  const quests = useExtra<QuestsAnswer>(story ? undefined : "/quests");
  if (story) return null;
  return (
    <TitleLine title={found ? count(found.quests.found, "quest") : titleOf(quests, kind, faction)} isCount tabs={tabs}>
      <ListButton />
      {!isBeside && (
        <div className={styles.search}>
          <QuestSearch />
        </div>
      )}
      <div className={styles.whole}>
        <ChooseEra />
        <TakeAlong name="quests" table="Quests" />
      </div>
    </TitleLine>
  );
}

function Quests() {
  const { addressWith } = useAddress();
  const navigate = useNavigate();
  const { found, results, faction, kind, story } = useQuests();
  // Another story is another page, and begins at its top.
  if (story) return <StoryPage key={story} factionKey={story} />;
  return (
    <>
      <PageSeo {...publicRouteSeo.quests} />
      {results || <AllQuests kind={kind} factionKey={faction} />}
      {found && (
        <p className={styles.clear}>
          <button onClick={() => navigate(addressWith({ q: null }, ""), { replace: true })}>Clear the search</button>
        </p>
      )}
    </>
  );
}
