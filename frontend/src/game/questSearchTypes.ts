/** The answer of the search in quests and events. The rules at the top of types.ts hold here too. */
import type { EventRow } from "./eventTypes";
import type { QuestRow } from "./questTypes";

/**
 * GET /api/game/search/quests?q=&faction=&most=. From two letters on. `faction` is the key of the one that the player has chosen: of equally
 * good hits, those that it can get come first. `most`: how many of the quests and of the events, 20 if it is not said.
 */
export interface QuestSearchAnswer {
  /** The question as it was typed. */
  q: string;
  quests: QuestHits<QuestRow>;
  events: QuestHits<EventRow>;
}

/** The best first: a name or a button, then a faction, a task, what an answer gives, the story, and in the end what somebody says. */
export interface QuestHits<Row> {
  /** How many there are. `hits` has the best of them. */
  found: number;
  hits: { row: Row; spot: QuestSpot }[];
}

/** Where in the row the words stand. */
export interface QuestSpot {
  /** `faction`: the one that has the quest. `reward`: also what an answer takes. */
  in: "name" | "answer" | "faction" | "task" | "reward" | "story" | "talk";
  /** The place in `answers`, from 0. Absent: it is not about one of them. */
  answer?: number;
  /** The place in the `tasks` of this answer, from 0. */
  task?: number;
  /** The sentence with the words. Absent for a name or a faction. After a slip or a higher number, the words typed do not stand in it. */
  line?: string;
}
