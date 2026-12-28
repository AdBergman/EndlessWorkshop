import { addressOf } from "@/app/addresses";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import type { QuestAnswer } from "@/game/questTypes";
import { textInWords } from "@/game/words";
import { placeInWords } from "./words";

/** What the browser and other sites call the page of a quest. */
export const QuestSeo = ({ quest: { ref, place, text } }: { quest: QuestAnswer }) => (
  <PageSeo
    title={`${[ref.name, place && `${place.faction.name}, ${placeInWords(place)}`].filter(Boolean).join(" · ")} | ${publicRouteSeo.quests.title}`}
    description={text ? textInWords(text) : publicRouteSeo.quests.description}
    path={addressOf(ref) ?? ""}
  />
);
