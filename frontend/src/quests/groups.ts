import type { QuestGroup, QuestRow, QuestsAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { countOf } from "@/parts/countOf";

export interface GroupOfQuests {
  /** In the address of its list. */
  id: string;
  name: string;
  /** Where its quests come from. */
  says: string;
  of: QuestGroup[];
}

/** The quests that belong to no story. */
export const groups: GroupOfQuests[] = [
  { id: "awakening", name: "Saiadha's Awakening", says: "Comes after the first Tidefall", of: ["awakening"] },
  { id: "world", name: "World Quests", says: "From Curiosities and Heroes of the world", of: ["curiosity", "hero"] },
  { id: "pacification", name: "Pacification Quests", says: "From villages, for a Parley", of: ["village"] },
];

/** The quests of a group. With a faction only those that it can get. */
export const questsOf = ({ of }: GroupOfQuests, quests: QuestRow[], faction?: Ref) =>
  quests.filter(
    ({ group, factions }) => of.includes(group) && (!faction || !factions || factions.some(({ key }) => key === faction.key)),
  );

/** "step 2 of 3", for quests that have the same name and follow each other. */
export function stepInWords(quest: QuestRow, quests: QuestRow[]): string | undefined {
  const isNext = (from: QuestRow, to: QuestRow) =>
    from.ref.name === to.ref.name && from.answers.some(({ tasks }) => tasks.some(({ leadsTo }) => leadsTo?.quest.key === to.ref.key));
  const count = (next: (from: QuestRow) => QuestRow | undefined) => {
    const seen = new Set([quest]);
    for (let at = next(quest); at && !seen.has(at); at = next(at)) seen.add(at);
    return seen.size - 1;
  };
  const before = count((from) => quests.find((other) => isNext(other, from)));
  const after = count((from) => quests.find((other) => isNext(from, other)));
  return before + after > 0 ? `step ${before + 1} of ${before + after + 1}` : undefined;
}

export const groupWith = (kind: string | undefined) => groups.find(({ id }) => id === kind);
export const factionWith = ({ stories }: QuestsAnswer, key: string | undefined) => stories.find(({ faction }) => faction.key === key)?.faction;

/** "218 quests", "32 of 218 quests". */
export function titleOf(quests: QuestsAnswer | undefined, kind: string | undefined, factionKey: string | undefined): string {
  if (!quests) return "Quests";
  const group = groupWith(kind);
  const all = quests.stories.reduce((sum, story) => sum + story.quests, quests.others.length);
  return countOf(group ? questsOf(group, quests.others, factionWith(quests, factionKey)).length : all, all, "quests");
}

/** "1 quest", "2 quests". */
export const count = (number: number, word: string) => `${number} ${word}${number === 1 ? "" : "s"}`;
