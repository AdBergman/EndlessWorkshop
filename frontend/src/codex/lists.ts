import { useMemo } from "react";
import type { EffectGroup, EffectsAnswer, ThingAnswer, WordsAnswer } from "@/game/codexTypes";
import { allOfKind } from "@/game/kinds";
import { useExtra } from "@/game/load";
import type { ListKind, Ref, SearchAnswer } from "@/game/types";

/** A list of the Codex, as it stands beside an entry. */
export interface CodexList {
  name: string;
  path: string;
  /** What stands in it. */
  kinds: ListKind[];
  /** Of all abilities and statuses only these. */
  group?: EffectGroup;
}

/** One name of a list. Only of an ability or a status it is known whether it is bad. */
export interface RowOfList {
  ref: Ref;
  negative?: true;
}

const listOf = (name: string, ...kinds: ListKind[]): CodexList => ({ name, path: `/search?kind=${kinds.join(",")}&most=500`, kinds });

/** What a player calls the groups of abilities and statuses. */
export const groupNames: Record<EffectGroup, string> = {
  battleStatus: "Statuses in battle",
  unitStatus: "Statuses of a Unit on the map",
  activeSkill: "Active Skills",
  passiveSkill: "Passive Skills",
  ruleOfBattle: "Rules of battle",
  settlementStatus: "Statuses of a City or Camp",
  otherStatus: "Other statuses",
};

const actions = listOf("Actions", "action", "factionAction", "constructionAction");
const places = listOf("Anomalies, terrains, wonders", "pointOfInterest", "terrain", "naturalWonder");
/** Kinds that share a list. Every other one has its own. */
const shared: Partial<Record<ListKind, CodexList>> = {
  action: actions,
  constructionAction: actions,
  factionAction: actions,
  naturalWonder: places,
  pointOfInterest: places,
  term: { name: "Words", path: "/words", kinds: ["term"] },
  terrain: places,
};

/** The list that a thing stands in. The ways to win stand on a page of their own, so the few with an entry have none. */
export function listWith(thing: ThingAnswer): CodexList | undefined {
  const { kind } = thing.ref;
  if (kind === "victoryCondition") return undefined;
  if (thing.status?.on === "publicOpinion") return listOfKind("publicOpinion");
  if (kind === "ability" || kind === "status") return { name: groupNames[groupOf(thing)], path: "/effects", kinds: [kind], group: groupOf(thing) };
  return listOfKind(kind);
}

export const listOfKind = (kind: ListKind): CodexList => shared[kind] ?? listOf(allOfKind(kind), kind);

/** As the list of all abilities and statuses is divided: EffectRow.java. */
function groupOf({ status, active, ruleOfBattle }: ThingAnswer): EffectGroup {
  if (!status) return ruleOfBattle ? "ruleOfBattle" : active ? "activeSkill" : "passiveSkill";
  if (status.inBattle) return "battleStatus";
  if (status.on === "unit") return "unitStatus";
  return status.on === "settlement" ? "settlementStatus" : "otherStatus";
}

/** Undefined while it is on the way, and when it cannot be had: an entry does without it. */
export function useRowsOf(list: CodexList | undefined): RowOfList[] | undefined {
  const answer = useExtra<EffectsAnswer | WordsAnswer | SearchAnswer>(list?.path);
  const group = list?.group;
  return useMemo(() => {
    if (!answer) return undefined;
    const rows: RowOfList[] = "words" in answer ? answer.words : "effects" in answer ? answer.effects.filter((row) => row.group === group) : answer.hits;
    return rows.toSorted(byName);
  }, [answer, group]);
}

const names = new Intl.Collator("en");

/** The server puts capital letters before small ones, "AI" before "Action". */
export const byName = (a: RowOfList, b: RowOfList) => names.compare(a.ref.name, b.ref.name);
