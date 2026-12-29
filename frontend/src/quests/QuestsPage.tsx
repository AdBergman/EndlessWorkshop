import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { changed, useAddress, useStep } from "@/app/useAddress";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer, Loading } from "@/game/Answer";
import { useAnswer, useExtra } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { QuestsAnswer } from "@/game/questTypes";
import { TakeAlong } from "@/parts/TakeAlong";
import { TitleLine } from "@/parts/TitleLine";
import { eventsAddress, storyAddress } from "./addresses";
import { AllEvents } from "./AllEvents";
import { AllQuests } from "./AllQuests";
import { EventPage } from "./EventPage";
import { Hits } from "./Hits";
import { count, titleOf } from "./groups";
import { useIsBeside } from "./listState";
import { ListButton, WithQuestList } from "./QuestList";
import { QuestPage } from "./QuestPage";
import { QuestSearch } from "./QuestSearch";
import { StoryPage } from "./StoryPage";
import { useQuestSearch } from "./useQuestSearch";
import styles from "./QuestsPage.module.css";

/** One quest or event, the story of a faction, all events, or all quests. */
export default function QuestsPage() {
  const { key, "*": rest = "" } = useParams();
  const [params] = useSearchParams();
  const [event] = rest.split("/");
  if (key === "events" && !event) return <Navigate to={eventsAddress()} replace />;
  return (
    <main className={`page ${styles.page}`}>
      {!key && params.get("view") === "events" ? (
        <Events />
      ) : (
        <WithQuestList>{!key ? <Quests /> : key === "events" ? <EventPage eventKey={event} /> : <QuestPage questKey={key} />}</WithQuestList>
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

function Quests() {
  const { params, addressWith } = useAddress();
  const navigate = useNavigate();
  const { tabs, found, results } = useBothTabs(false);
  const isBeside = useIsBeside();
  const faction = params.get("faction") ?? undefined;
  const kind = params.get("kind") ?? undefined;
  const isStory = faction && !kind && !results;
  const quests = useExtra<QuestsAnswer>(isStory ? undefined : "/quests");
  // Another story is another page, and begins at its top.
  if (isStory) return <StoryPage key={faction} factionKey={faction} />;
  const title = found ? `${count(found.quests.found, "quest")} with “${found.q}”` : titleOf(quests, kind, faction);
  return (
    <>
      <TitleLine title={title} isCount tabs={tabs}>
        <ListButton />
        {!isBeside && (
          <div className={styles.search}>
            <QuestSearch />
          </div>
        )}
        <div className={styles.whole}>
          <TakeAlong name="quests" table="Quests" />
        </div>
      </TitleLine>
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
