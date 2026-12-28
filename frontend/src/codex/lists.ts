import { useMemo } from "react";
import type { EffectGroup, EffectsAnswer, KindAnswer, ThingAnswer, WordsAnswer } from "@/game/codexTypes";
import { allOfKind } from "@/game/kinds";
import { useExtra } from "@/game/load";
import type { ListKind, Ref, SearchAnswer } from "@/game/types";
import { listElsewhere, rowOf } from "./contents/contents";

/** A list of the Codex, as it stands beside an entry. */
export interface CodexList {
  name: string;
  path: string;
  /** What stands in it. */
  kinds: ListKind[];
  /** Of all abilities and statuses only these. */
  group?: EffectGroup;
}

export interface RowOfList {
  ref: Ref;
}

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

/** The list that a thing stands in. The ways to win stand on a page of their own, so the few with an entry have none. */
export function listWith(thing: ThingAnswer): CodexList | undefined {
  const { kind } = thing.ref;
  if (kind === "victoryCondition") return undefined;
  if (thing.status?.on === "publicOpinion") return listOfKind("publicOpinion");
  if (kind === "ability" || kind === "status") return { name: groupNames[groupOf(thing)], path: "/effects", kinds: [kind], group: groupOf(thing) };
  return listOfKind(kind);
}

/** Several kinds can share a list. One that the contents do not name has its own. */
export function listOfKind(kind: ListKind): CodexList {
  const { name, kinds = [kind] } = rowOf(kind) ?? { name: allOfKind(kind) };
  return { name, path: pathOf(kinds), kinds };
}

function pathOf(kinds: ListKind[]): string {
  if (kinds[0] === "term") return "/words";
  // What has its table in the Codex. Of the others only the names are needed, beside an entry.
  return listElsewhere(kinds[0]) ? `/search?kind=${kinds.join(",")}&most=500` : `/codex/rows?kind=${kinds.join(",")}`;
}

/** As the list of all abilities and statuses is divided: EffectRow.java. */
function groupOf({ status, active, ruleOfBattle }: ThingAnswer): EffectGroup {
  if (!status) return ruleOfBattle ? "ruleOfBattle" : active ? "activeSkill" : "passiveSkill";
  if (status.inBattle) return "battleStatus";
  if (status.on === "unit") return "unitStatus";
  return status.on === "settlement" ? "settlementStatus" : "otherStatus";
}

/** Undefined while it is on the way, and when it cannot be had: an entry does without it. */
export function useRowsOf(list: CodexList | undefined): RowOfList[] | undefined {
  const answer = useExtra<EffectsAnswer | KindAnswer | SearchAnswer | WordsAnswer>(list?.path);
  const group = list?.group;
  return useMemo(() => {
    if (!answer) return undefined;
    return rowsOf(answer, group).toSorted(byName);
  }, [answer, group]);
}

function rowsOf(answer: EffectsAnswer | KindAnswer | SearchAnswer | WordsAnswer, group?: EffectGroup): RowOfList[] {
  if ("words" in answer) return answer.words;
  if ("effects" in answer) return answer.effects.filter((row) => row.group === group);
  return "rows" in answer ? answer.rows : answer.hits;
}

const names = new Intl.Collator("en");

/** The server puts capital letters before small ones, "AI" before "Action". */
export const byName = (a: RowOfList, b: RowOfList) => names.compare(a.ref.name, b.ref.name);
