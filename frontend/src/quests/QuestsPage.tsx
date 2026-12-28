import { Navigate, useParams, useSearchParams } from "react-router-dom";
import { Banner } from "@/parts/Banner";
import { Tabs } from "@/parts/Tabs";
import art from "@/parts/art/quests.webp";
import smallArt from "@/parts/art/quests-small.webp";
import { eventsAddress, storyAddress } from "./addresses";
import { AllEvents } from "./AllEvents";
import { AllQuests } from "./AllQuests";
import { EventPage } from "./EventPage";
import { QuestPage } from "./QuestPage";
import { StoryPage } from "./StoryPage";
import styles from "./QuestsPage.module.css";

/** One quest or event, the story of a faction, all events, or the way in to all quests. */
export default function QuestsPage() {
  const { key, "*": rest = "" } = useParams();
  const [params] = useSearchParams();
  const faction = params.get("faction");
  const isEvents = params.get("view") === "events";
  if (key === "events") {
    const [event] = rest.split("/");
    return event ? <EventPage eventKey={event} /> : <Navigate to={eventsAddress()} replace />;
  }
  if (key) return <QuestPage questKey={key} />;
  const whose = faction ? { key: faction } : undefined;
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Chronicles" title="Quests" art={art} smallArt={smallArt} />
      <div className={styles.tabs}>
        <Tabs
          label="Quests and events"
          tabs={[
            { name: "Quests", address: whose ? storyAddress(whose) : "/quests", current: !isEvents },
            { name: "Events", address: eventsAddress(whose), current: isEvents },
          ]}
        />
      </div>
      {/* Another story is another page, and begins at its top. */}
      {isEvents ? <AllEvents /> : faction ? <StoryPage key={faction} factionKey={faction} /> : <AllQuests />}
    </main>
  );
}
