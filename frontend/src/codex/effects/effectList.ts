import type { Does, EffectGroup, EffectRow } from "@/game/codexTypes";
import { allOfKind, oneOf } from "@/game/kinds";
import { search, type SearchResult } from "@/game/sentences";
import type { EffectLine, Kind } from "@/game/types";
import { turns as inTurns } from "@/game/words";
import { byName } from "../lists";

/** In the order of the list: what stands on a Unit in a battle is asked for most often. */
export const groups: EffectGroup[] = [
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
  givesStatus: "Apply a status",
  takesStatusAway: "Remove a status",
};

/** Where a player meets them. The few others stand in the row itself. */
export const owners: Kind[] = ["unit", "heroSkill", "equipment", "narrativeEvent", "quest", "factionAction"];

export interface EffectFilters {
  question: string;
  /** Only one of the two. */
  kind?: "ability" | "status";
  group?: EffectGroup;
  does?: Does;
  who?: Kind;
  isNegative: boolean;
}

/** What the address asks for. A word that is no filter is none. */
export function filtersOf(params: URLSearchParams): EffectFilters {
  const [kind, group, does, who] = ["kind", "group", "does", "who"].map((name) => params.get(name));
  return {
    question: (params.get("q") ?? "").trim(),
    kind: kind === "ability" || kind === "status" ? kind : undefined,
    group: groups.find((one) => one === group),
    // The file has such words only for abilities, and a bad one only among the statuses.
    does: does && Object.hasOwn(doing, does) && kind !== "status" ? (does as Does) : undefined,
    who: owners.find((one) => one === who),
    isNegative: params.get("negative") === "1" && kind !== "ability",
  };
}

/** What a row says. Most texts beside lines only announce them: "Will greatly improve the Approval of this City." */
export function linesOf({ effects, text }: EffectRow): EffectLine[] {
  return effects ?? (text ? [{ text }] : []);
}

/** What passes a filter, under its name in the address. */
export const passes = {
  kind: ({ ref }: EffectRow, kind: string) => ref.kind === kind,
  group: (row: EffectRow, group: string) => row.group === group,
  does: (row: EffectRow, does: string) => !!row.does?.includes(does as Does),
  who: (row: EffectRow, who: string) => !!row.who?.[who as Kind],
  negative: (row: EffectRow, _: string) => !!row.negative,
};

export const noEffectFilters: Record<keyof typeof passes, null> = { kind: null, group: null, does: null, who: null, negative: null };

export function found(rows: EffectRow[], { question, kind, group, does, who, isNegative }: EffectFilters): SearchResult<EffectRow> {
  const isInside = (row: EffectRow) =>
    (!kind || passes.kind(row, kind)) &&
    (!group || passes.group(row, group)) &&
    (!does || passes.does(row, does)) &&
    (!who || passes.who(row, who)) &&
    (!isNegative || passes.negative(row, "1"));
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
function howLong({ turns, lasts, endsEarlier }: EffectRow): string | undefined {
  if (turns !== undefined) return inTurns(turns);
  if (!lasts) return undefined;
  const words = lasts.length > 1 ? "for the Battle Round or the Battle" : lasts[0] === "round" ? "for the Battle Round" : "until the Battle ends";
  return endsEarlier ? `at most ${words}` : words;
}

/** "16 Units", "4 Abilities", the most first. Empty: nobody is known, and its entry says why. */
export function whoInWords({ who = {}, group, setByTheGame }: EffectRow): string[] {
  const counts = Object.entries(who).sort(([, a], [, b]) => b - a);
  const known = counts.map(([kind, count]) => `${count} ${count === 1 ? oneOf(kind as Kind) : allOfKind(kind as Kind)}`);
  if (setByTheGame) return [...known, "The game itself"];
  return known.length === 0 && group === "ruleOfBattle" ? ["Every Unit"] : known;
}

/** Whether it is bad, and how long it stays. */
export const underName = (row: EffectRow) => [row.negative && "Negative", howLong(row)].filter(Boolean).join(", ");
