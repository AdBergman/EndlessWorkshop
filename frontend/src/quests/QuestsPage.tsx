import { Navigate, useNavigate, useParams } from "react-router-dom";
import { changed, useAddress } from "@/app/useAddress";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer, Loading } from "@/game/Answer";
import { useAnswer } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { Banner } from "@/parts/Banner";
import { Tabs } from "@/parts/Tabs";
import art from "@/parts/art/quests.webp";
import smallArt from "@/parts/art/quests-small.webp";
import { eventsAddress, storyAddress } from "./addresses";
import { AllEvents } from "./AllEvents";
import { AllQuests } from "./AllQuests";
import { EventPage } from "./EventPage";
import { Hits } from "./Hits";
import { QuestFilters } from "./QuestFilters";
import { QuestPage } from "./QuestPage";
import { StoryPage } from "./StoryPage";
import { useQuestSearch } from "./useQuestSearch";
import styles from "./QuestsPage.module.css";

/** One quest or event, the story of a faction, all events, or the way in to all quests. */
export default function QuestsPage() {
  const { key, "*": rest = "" } = useParams();
  if (key === "events") {
    const [event] = rest.split("/");
    return event ? <EventPage eventKey={event} /> : <Navigate to={eventsAddress()} replace />;
  }
  return key ? <QuestPage questKey={key} /> : <AllOfThem />;
}

/** Both tabs, and the search over them. */
function AllOfThem() {
  const { params, addressWith } = useAddress();
  const navigate = useNavigate();
  const [{ faction: mine }] = useMyGame();
  const faction = params.get("faction");
  const isEvents = params.get("view") === "events";
  const q = params.get("q");
  const { isSearching, path, found } = useQuestSearch(q ?? "", faction ?? mine?.key);
  const whose = faction ? { key: faction } : undefined;
  const isNothing = found && found.quests.found + found.events.found === 0;
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Chronicles" title="Quests" art={art} smallArt={smallArt} />
      <div className={styles.tabs}>
        <Tabs
          label="Quests and events"
          tabs={[
            { name: "Quests", address: changed(whose ? storyAddress(whose) : "/quests", { q }), current: !isEvents, found: found?.quests.found },
            { name: "Events", address: changed(eventsAddress(whose), { q }), current: isEvents, found: found?.events.found },
          ]}
        />
      </div>
      <QuestFilters isEvents={isEvents} isSearching={isSearching} />
      <p className={isNothing ? undefined : styles.unseen}>
        <span role="status">
          {found && (isNothing ? "No quest or event has these words." : `Quests: ${found.quests.found}. Events: ${found.events.found}.`)}
        </span>{" "}
        {isNothing && <button onClick={() => navigate(addressWith({ q: null }, ""), { replace: true })}>Clear</button>}
      </p>
      {isSearching && <PageSeo {...publicRouteSeo.quests} />}
      {found ? (
        <Hits answer={found} isEvents={isEvents} />
      ) : path ? (
        <Answer key={path} of="search">
          <Asked path={path} />
        </Answer>
      ) : isEvents ? (
        <AllEvents />
      ) : faction ? (
        // Another story is another page, and begins at its top.
        <StoryPage key={faction} factionKey={faction} />
      ) : (
        <AllQuests />
      )}
    </main>
  );
}

/** Shows that the search is on its way, and tells the Answer around it when it has failed. */
function Asked({ path }: { path: string }) {
  useAnswer(path);
  return <Loading of="search" />;
}
