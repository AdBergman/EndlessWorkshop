import type { Does, EffectGroup, EffectRow } from "@/game/codexTypes";
import { allOfKind, oneOf } from "@/game/kinds";
import { search, type SearchResult } from "@/game/sentences";
import type { EffectLine, Kind } from "@/game/types";
import { turns as inTurns } from "@/game/words";
import { byName } from "../lists";
import { plainLines } from "../plainLines";

/** In the order of the list: what stands on a Unit in a battle is asked for most often. */
const groups: EffectGroup[] = [
  "battleStatus",
  "unitStatus",
  "activeSkill",
  "passiveSkill",
  "ruleOfBattle",
  "settlementStatus",
  "otherStatus",
];

/** What an ability does in a battle, in the words of the filter. */
export const doing: Record<Does, string> = {
  damage: "Damage",
  heal: "Heal",
  shield: "Shield",
  push: "Push",
  teleport: "Teleport",
  summon: "Summon",
  givesStatus: "Puts a status on",
  takesStatusAway: "Takes a status away",
};

/** Where a player meets them. The few others stand in the row itself. */
export const owners: Kind[] = ["unit", "heroSkill", "equipment", "narrativeEvent", "quest", "factionAction"];

export interface EffectFilters {
  question: string;
  /** Only one of the two. */
  kind?: "ability" | "status";
  does?: Does;
  who?: Kind;
  isNegative: boolean;
}

/** What the address asks for. A word that is no filter is none. */
export function filtersOf(params: URLSearchParams): EffectFilters {
  const [kind, does, who] = ["kind", "does", "who"].map((name) => params.get(name));
  return {
    question: (params.get("q") ?? "").trim(),
    kind: kind === "ability" || kind === "status" ? kind : undefined,
    // The file has such words only for abilities, and a bad one only among the statuses.
    does: does && Object.hasOwn(doing, does) && kind !== "status" ? (does as Does) : undefined,
    who: owners.find((one) => one === who),
    isNegative: params.get("negative") === "1" && kind !== "ability",
  };
}

/** What a row says. Most texts beside lines only announce them: "Will greatly improve the Approval of this City." */
export function linesOf({ effects, text, negative }: EffectRow): EffectLine[] {
  return effects ? plainLines(effects, negative) : text ? [{ text }] : [];
}

export function found(rows: EffectRow[], { question, kind, does, who, isNegative }: EffectFilters): SearchResult<EffectRow> {
  const isInside = (row: EffectRow) =>
    (!kind || row.ref.kind === kind) &&
    (!does || !!row.does?.includes(does)) &&
    (!who || !!row.who?.[who]) &&
    (!isNegative || !!row.negative);
  return search(question, rows, isInside, (row) => ({
    name: row.ref.name,
    names: [row.ref.name],
    who: [],
    does: [{ ref: row.ref, effects: linesOf(row) }],
  }));
}

/** The groups that have rows, each by name. Of two with one name the one that says something comes first. */
export function inGroups(rows: EffectRow[]): { group: EffectGroup; rows: EffectRow[] }[] {
  const isSilent = (row: EffectRow) => Number(linesOf(row).length === 0);
  return groups
    .map((group) => ({ group, rows: rows.filter((row) => row.group === group).sort((a, b) => byName(a, b) || isSilent(a) - isSilent(b)) }))
    .filter(({ rows }) => rows.length > 0);
}

/** How long a status stays, as far as it can be said in a row. */
export function howLong({ turns, lasts, endsEarlier }: EffectRow): string | undefined {
  if (turns !== undefined) return inTurns(turns);
  if (!lasts) return undefined;
  const words = lasts.length > 1 ? "for the Battle Round or the Battle" : lasts[0] === "round" ? "for the Battle Round" : "until the Battle ends";
  return endsEarlier ? `at most ${words}` : words;
}

/** "16 Units", "4 Abilities", the most first. Its entry says why nobody is known. */
export function whoInWords({ who = {}, group, setByTheGame }: EffectRow): { count?: number; words: string }[] {
  const counts = Object.entries(who).sort(([, a], [, b]) => b - a);
  const known = counts.map(([kind, count]) => ({ count, words: count === 1 ? oneOf(kind as Kind) : allOfKind(kind as Kind) }));
  if (setByTheGame) return [...known, { words: "The game itself" }];
  if (known.length > 0) return known;
  return [{ words: group === "ruleOfBattle" ? "Every Unit" : "Not known" }];
}
