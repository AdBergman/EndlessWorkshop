import type { Ref } from "@/game/types";

/** The map of a story, at the row of a quest if one is given. */
export const storyAddress = ({ key }: Ref, quest?: Ref) => `/quests?faction=${encodeURIComponent(key)}${quest ? `#${quest.key}` : ""}`;

/** What a link to a map tells its page. */
export interface StoryState {
  faction: Ref;
}
