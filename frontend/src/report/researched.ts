import type { Named } from "@/game/named";
import type { DroppedTechnologiesAnswer, Technology } from "@/game/technologyTypes";
import { nameIn, today } from "@/technologies/sharedPlan";
import { beginOfEra, type EmpireName } from "./empires";
import type { Empire, Researched } from "./readReport";

/** The technologies as the site has them. */
export interface Today {
  technologies: Technology[];
  dropped: DroppedTechnologiesAnswer;
}

/** What an empire researched, with what we know of it. */
export interface Entry extends Researched {
  id: string;
  /** Ours, or that of the report where we have none. */
  title: string;
  /** Undefined when it is not in today's game, and while we do not know. */
  technology?: Technology;
}

/** One technology and who had it when. The version that a faction has of its own counts as the same one. */
export interface TechnologyRow {
  id: string;
  title: string;
  /** Yours, or the one for all, or that of whoever had it first. */
  technology?: Technology;
  entries: Entry[];
  first: number;
}

/** @param know undefined when it could not be loaded: then the report's words are all there is. */
export function entriesOf(researched: Researched[], names: Map<number, EmpireName>, know: Today | undefined): Entry[] {
  const nameOf = know && nameIn(know.technologies, know.dropped);
  return researched.map((one, index) => {
    const known: Named | undefined = nameOf?.(one.key);
    const technology = known && today(names.get(one.empire)?.faction, known, know!.technologies);
    // A name that is only the key again says less than the word of the report.
    const ours = technology?.ref.name ?? (known && known.name !== one.key ? known.name : undefined);
    return { ...one, id: `${index}`, technology, title: ours ?? one.name ?? one.key };
  });
}

export function rowsOf(entries: Entry[], you: number): TechnologyRow[] {
  const rows = Map.groupBy(entries, ({ title, technology }) => `${technology ? "" : "not in the game: "}${title}`);
  return [...rows].map(([id, same]) => {
    const { technology } =
      same.find(({ empire }) => empire === you) ?? same.find((one) => one.technology?.onlyFor.length === 0) ?? same[0];
    return { id, title: same[0].title, technology, entries: same, first: Math.min(...same.map(({ turn }) => turn)) };
  });
}

/** Whether every word is in one of its names, and every number is its turn. */
export function matches(question: string): (entry: Entry) => boolean {
  const words = question.toLowerCase().split(/\s+/).filter(Boolean);
  return ({ title, name, turn }) => {
    const names = `${title} ${name ?? ""}`.toLowerCase();
    return words.every((word) => (isNumber(word) ? Number(word) === turn : names.includes(word)));
  };
}

const isNumber = (word: string) => /^\d+$/.test(word);

/** The turns that were asked for. */
export const turnsIn = (question: string) => question.split(/\s+/).filter(isNumber).map(Number);

interface EraOfGame {
  era: number;
  /** Undefined for the first one, which is there from the start. */
  from?: number;
  entries: Entry[];
}

/** The Eras of an empire in this game. Undefined when the report does not say when one of them began: every other one would then be too long. */
export function inEras(empire: Empire | undefined, entries: Entry[]): EraOfGame[] | undefined {
  if (!empire) return undefined;
  const eras: { era: number; from?: number }[] = [{ era: 1 }];
  for (let era = 2; era < Math.max(empire.eraTurns.length, (empire.lastEra ?? 0) + 1); era++) {
    const from = beginOfEra(empire, era);
    if (from === null) return undefined;
    if (from > 0) eras.push({ era, from });
  }
  if (eras.length === 1 && !empire.lastEra) return undefined;
  // So each stands once, whatever the file says of the Eras.
  const eraAt = (turn: number) => eras.findLast(({ from = 0 }) => from <= turn);
  return eras.map((one) => ({ ...one, entries: entries.filter(({ turn }) => eraAt(turn) === one) }));
}
