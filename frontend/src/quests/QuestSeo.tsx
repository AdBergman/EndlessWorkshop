import { addressOf } from "@/app/addresses";
import PageSeo from "@/components/Seo/PageSeo";
import type { QuestAnswer } from "@/game/questTypes";

/** What the browser and other sites call the page of a quest. One that no player can reach any more is not for a search. */
export const QuestSeo = ({ quest: { ref, heading, reachable } }: { quest: QuestAnswer }) => (
  <PageSeo {...heading} path={addressOf(ref)} robots={reachable ? undefined : "noindex"} />
);
