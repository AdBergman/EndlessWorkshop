import { addressOf } from "@/app/addresses";
import type { Named } from "@/game/named";
import type { QuestStop } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import type { Reading } from "./reading";

/** The map of a story, at the row of a quest if one is given. */
export const storyAddress = ({ key }: Pick<Named, "key">, quest?: Ref) => `/quests?faction=${encodeURIComponent(key)}${quest ? `#${quest.key}` : ""}`;

/** What a link to a map tells its page. */
export interface StoryState {
  faction: Named;
}

/** The dialogue from a quest on. */
export const bookAddress = (quest: Ref) => `${addressOf(quest) ?? ""}?mode=lore`;

export const isBook = (params: URLSearchParams) => params.get("mode") === "lore";

/** What a link to a quest tells its page, and what the page of a book writes down for itself. */
export interface QuestState extends QuestStop {
  reading?: Reading;
  /** See usePlaceOfAddress. */
  stays?: true;
}
