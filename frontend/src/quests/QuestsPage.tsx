import { useParams } from "react-router-dom";
import { QuestPage } from "./QuestPage";

/** One quest. */
export default function QuestsPage() {
  const { key = "" } = useParams();
  return <QuestPage questKey={key} />;
}
