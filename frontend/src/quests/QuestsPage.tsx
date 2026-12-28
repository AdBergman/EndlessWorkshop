import { useParams, useSearchParams } from "react-router-dom";
import { Banner } from "@/parts/Banner";
import art from "@/parts/art/quests.webp";
import smallArt from "@/parts/art/quests-small.webp";
import { AllQuests } from "./AllQuests";
import { QuestPage } from "./QuestPage";
import { StoryPage } from "./StoryPage";
import styles from "./QuestsPage.module.css";

/** One quest, the story of a faction, or the way in to all of them. */
export default function QuestsPage() {
  const { key } = useParams();
  const [params] = useSearchParams();
  const faction = params.get("faction");
  if (key) return <QuestPage questKey={key} />;
  return (
    <main className={`page ${styles.page}`}>
      <Banner subject="Chronicles" title="Quests" art={art} smallArt={smallArt} />
      {/* Another story is another page, and begins at its top. */}
      {faction ? <StoryPage key={faction} factionKey={faction} /> : <AllQuests />}
    </main>
  );
}
