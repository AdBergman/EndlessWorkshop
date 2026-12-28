import type { Treaty, TreatyCondition } from "@/game/factionTypes";
import { search } from "@/game/sentences";
import { isAmong } from "../words";
import { linesOf } from "./words";

/** Looks into all that the table says. */
export const findTreaties = (treaties: Treaty[], question: string) =>
  search(question, treaties, () => true, (treaty) => {
    const { ref, conditions, instead, effects } = treaty;
    const asked = [...conditions, ...instead].flatMap(({ thing, factions, givenBy }) => [
      ...(thing ? [thing] : []),
      ...factions,
      ...givenBy.flatMap((giver) => [giver.ref, ...giver.factions]),
    ]);
    return {
      name: ref.name,
      names: [ref, ...asked].map(({ name }) => name),
      who: [ref.name],
      does: [{ ref, effects: [...effects, ...linesOf(treaty).map((text) => ({ text: [{ text }] }))] }],
    };
  });

export interface TreatyGroup {
  title: string;
  treaties: Treaty[];
  /** What all of them share, so that no row says it. */
  isFreeToPropose: boolean;
  isForever: boolean;
  /** The turns of the truce that each of them brings. */
  truce?: number;
}

const needsWar = ({ notIn }: Treaty) => notIn.includes("Peace");

/** The treaties by when one can use them and who decides. */
export function groupsOf(treaties: Treaty[]): TreatyGroup[] {
  const isAlone = (treaty: Treaty) => !needsWar(treaty) && !treaty.signedByBoth;
  return [
    { title: "In peace, both sides sign", treaties: treaties.filter((treaty) => !needsWar(treaty) && treaty.signedByBoth) },
    { title: "In peace, you decide alone", treaties: treaties.filter(isAlone) },
    { title: "During a war", treaties: treaties.filter(needsWar) },
  ]
    .filter((group) => group.treaties.length > 0)
    .map((group) => ({
      ...group,
      isFreeToPropose: group.treaties.every(({ toPropose }) => toPropose.highest === 0),
      isForever: group.treaties.every(({ toCancel }) => !toCancel),
      truce: group.treaties.every(({ truce }) => truce === group.treaties[0].truce) ? group.treaties[0].truce : undefined,
    }));
}

/** Whether this faction can ever meet it. What is not about factions, such as a technology, can always be met. */
function canMeet({ mustNot, factions, givenBy }: TreatyCondition, faction: { key: string }): boolean {
  if (mustNot) return !isAmong(factions, faction);
  if (factions.length === 0 && givenBy.length === 0) return true;
  return isAmong(factions, faction) || givenBy.some((giver) => giver.factions.length === 0 || isAmong(giver.factions, faction));
}

/** The conditions because of which a faction can never use a treaty, neither as the one that proposes it nor as the other one. */
export function whyNever({ conditions, instead, signedByBoth, eitherWay }: Treaty, faction?: { key: string }): TreatyCondition[] {
  if (!faction) return [];
  const closedFor = (side: TreatyCondition["side"]) =>
    conditions.filter((condition) => [side, "both"].includes(condition.side) && !canMeet(condition, faction));
  const closed = closedFor("proposer");
  if (closed.length === 0) return [];
  if (instead.some((condition) => condition.side !== "other" && canMeet(condition, faction))) return [];
  if ((signedByBoth || eitherWay) && closedFor("other").length === 0) return [];
  return closed;
}
