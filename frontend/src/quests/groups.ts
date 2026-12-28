import type { QuestGroup, QuestRow } from "@/game/questTypes";
import type { Ref } from "@/game/types";

export interface GroupOfQuests {
  name: string;
  /** Where its quests come from. */
  says: string;
  of: QuestGroup[];
}

/** The quests that belong to no story. */
export const groups: GroupOfQuests[] = [
  { name: "Saiadha's Awakening Quest", says: "Comes after the first Tidefall", of: ["awakening"] },
  { name: "World Quests", says: "From Curiosities and Heroes of the world", of: ["curiosity", "hero"] },
  { name: "Pacification Quests", says: "From villages, for a Parley", of: ["village"] },
];

/** The quests of a group. With a faction those that it can get, and those where the file does not say who can. */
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
