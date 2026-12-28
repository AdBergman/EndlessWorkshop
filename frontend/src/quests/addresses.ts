import { addressOf } from "@/app/addresses";
import type { Named } from "@/game/named";
import type { QuestStop } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import type { Reading } from "./reading";

/** The map of a story, at the row of a quest if one is given. */
export const storyAddress = ({ key }: Pick<Named, "key">, quest?: Ref) => `/quests?faction=${encodeURIComponent(key)}${quest ? `#${quest.key}` : ""}`;

/** The quests of one kind that belong to no story, all of them or those that a faction can get. */
export const kindAddress = (kind: string, faction?: Pick<Named, "key">) =>
  `/quests?kind=${kind}${faction ? `&faction=${encodeURIComponent(faction.key)}` : ""}`;

/** Where the server has the story of a faction. */
export const storyPath = (key: string) => `/quests/stories/${encodeURIComponent(key)}`;

/** All events, or first those that a faction can get. At the row of one if it is given. */
export const eventsAddress = (faction?: Pick<Named, "key">, event?: Ref) =>
  `/quests?view=events${faction ? `&faction=${encodeURIComponent(faction.key)}` : ""}${event ? `#${event.key}` : ""}`;

/** What a link to a map tells its page. */
export interface StoryState {
  faction: Named;
}

/** The dialogue of an event, or from a quest on. */
export const bookAddress = (questOrEvent: Ref) => `${addressOf(questOrEvent) ?? ""}?mode=lore`;

export const isBook = (params: URLSearchParams) => params.get("mode") === "lore";

/** What a link to a quest or an event tells its page, and what the page of a book writes down for itself. */
export interface QuestState extends QuestStop {
  reading?: Reading;
  /** See usePlaceOfAddress. */
  stays?: true;
}
