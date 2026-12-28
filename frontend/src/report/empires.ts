import type { Ref } from "@/game/types";
import type { Empire, Measure } from "./readReport";

export interface EmpireName {
  /** Undefined when the game has no such faction today, or the report does not say it. */
  faction?: Ref;
  /** "Last Lords 2". */
  name: string;
  isYou: boolean;
}

/** Our name of its faction. A number tells those apart that play the same one, without yours: it is known by "(you)". */
export function nameEmpires(empires: Empire[], factions: Ref[], you: number): Map<number, EmpireName> {
  const all = empires.map(({ index, factionKey, factionName }) => {
    const faction = factions.find(({ key }) => key === factionKey);
    return { index, faction, name: faction?.name ?? factionName ?? factionKey ?? "Empire", isYou: index === you };
  });
  return new Map(
    all.map(({ index, faction, name, isYou }) => {
      const same = all.filter((other) => other.name === name && !other.isYou);
      const number = same.findIndex((other) => other.index === index) + 1;
      return [index, { faction, name: isYou || same.length === 1 ? name : `${name} ${number}`, isYou }];
    }),
  );
}

export const inWords = ({ name, isYou }: EmpireName) => (isYou ? `${name} (you)` : name);

/** At the end of the game. Null: not known. */
export const atTheEnd = ({ turns }: Empire, measure: Measure): number | null => turns.at(-1)?.[measure] ?? null;

/** The turn since which an empire has had no City. Undefined when it has one, never had one, or nobody knows. */
export function withoutCitySince({ turns }: Empire): number | undefined {
  const last = turns.findLastIndex(({ cities }) => cities !== 0);
  return turns[last]?.cities ? turns[last + 1]?.turn : undefined;
}

/** The turn on which an Era began for an empire. 0: it never did. Null: not known. */
export function beginOfEra({ eraTurns, lastEra }: Empire, era: number): number | null {
  const turn = eraTurns[era] ?? null;
  // The mod writes 0 for what did not happen. An Era that the empire was in did.
  return turn === 0 && lastEra !== null && lastEra >= era ? null : turn;
}
