import { useParams, useSearchParams } from "react-router-dom";
import { QuestPage } from "./QuestPage";
import { StoryPage } from "./StoryPage";

/** One quest, or the story of a faction. */
export default function QuestsPage() {
  const { key } = useParams();
  const [params] = useSearchParams();
  const faction = params.get("faction") ?? "";
  // Another story is another page, and begins at its top.
  return key ? <QuestPage questKey={key} /> : <StoryPage key={faction} factionKey={faction} />;
}
