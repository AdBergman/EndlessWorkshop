import type { TreatiesAnswer, Treaty, TreatyCondition } from "@/game/factionTypes";
import { search } from "@/game/sentences";
import { isAmong } from "../words";
import { linesOf } from "./words";

const needsWar = ({ notIn }: Treaty) => notIn.includes("Peace");

/** By when one can use them and who decides. The game calls what both sign a treaty, and what one side says alone a declaration. */
export const whens = [
  { value: "signed", title: "Treaties", note: "in peace, both sides sign", holds: (treaty: Treaty) => !needsWar(treaty) && treaty.signedByBoth },
  { value: "declared", title: "Declarations", note: "in peace, one side alone", holds: (treaty: Treaty) => !needsWar(treaty) && !treaty.signedByBoth },
  { value: "war", title: "War", note: "only during a war", holds: needsWar },
];

/**
 * Looks into all that the table and the opened rows say.
 *
 * @param when one of `whens`, where only those are wanted
 */
export function findTreaties(answer: TreatiesAnswer, question: string, when?: string | null) {
  const groups = groupsOf(answer.treaties);
  const { holds = () => true } = whens.find(({ value }) => value === when) ?? {};
  return search(question, answer.treaties, holds, (treaty) => {
    const { ref, conditions, instead, effects } = treaty;
    const asked = [...conditions, ...instead].flatMap(({ thing, factions, givenBy }) => [
      ...(thing ? [thing] : []),
      ...factions,
      ...givenBy.flatMap((giver) => [giver.ref, ...giver.factions]),
    ]);
    const group = groups.find(({ treaties }) => treaties.includes(treaty))!;
    const lines = [group.title, ...group.shared, ...linesOf(treaty, answer)];
    return {
      name: ref.name,
      names: [ref, ...asked].map(({ name }) => name),
      who: [ref.name],
      does: [{ ref, effects: [...effects, ...lines.map((text) => ({ text: [{ text }] }))] }],
    };
  });
}

export interface TreatyGroup {
  title: string;
  treaties: Treaty[];
  /** What all of them share, so that no row says it. */
  isFreeToPropose: boolean;
  isForever: boolean;
  /** The same in words, after when they can be used, and with the truce that each of them brings. */
  shared: string[];
}

/** The treaties by when one can use them and who decides. */
export function groupsOf(treaties: Treaty[]): TreatyGroup[] {
  return whens
    .map(({ title, note, holds }) => ({ title, note, treaties: treaties.filter(holds) }))
    .filter((group) => group.treaties.length > 0)
    .map(({ title, note, treaties }) => {
      const isFreeToPropose = treaties.every(({ toPropose }) => toPropose.highest === 0);
      const isForever = treaties.every(({ toRevoke }) => !toRevoke);
      const [{ truce }] = treaties;
      const shared = [
        note,
        isFreeToPropose && "all free to propose",
        isForever && "none can be revoked",
        truce && treaties.every((treaty) => treaty.truce === truce) && `each brings a truce of ${truce} turns`,
      ].filter((words) => typeof words === "string");
      return { title, treaties, isFreeToPropose, isForever, shared };
    });
}

/** Whether this faction can ever meet it. What is not about factions, such as a technology, can always be met. */
function canMeet({ mustNot, factions, givenBy }: TreatyCondition, faction: { key: string }): boolean {
  if (mustNot) return !isAmong(factions, faction);
  if (factions.length === 0 && givenBy.length === 0) return true;
  return isAmong(factions, faction) || givenBy.some((giver) => giver.factions.length === 0 || isAmong(giver.factions, faction));
}

/** The conditions on one side of a treaty that a faction can never meet. */
const closedFor = ({ conditions }: Treaty, side: TreatyCondition["side"], faction: { key: string }) =>
  conditions.filter((condition) => [side, "both"].includes(condition.side) && !canMeet(condition, faction));

/** The conditions because of which a faction can never propose a treaty, nor sign it as the other one. */
export function whyNever(treaty: Treaty, faction?: { key: string }): TreatyCondition[] {
  if (!faction) return [];
  const { instead, signedByBoth, eitherWay } = treaty;
  const closed = closedFor(treaty, "proposer", faction);
  if (closed.length === 0) return [];
  if (instead.some((condition) => condition.side !== "other" && canMeet(condition, faction))) return [];
  if ((signedByBoth || eitherWay) && closedFor(treaty, "other", faction).length === 0) return [];
  return closed;
}

/** Whether somebody else can declare it to this faction. What both sign, it can also refuse. */
export const canBeDeclaredTo = (treaty: Treaty, faction: { key: string }) =>
  !treaty.signedByBoth && closedFor(treaty, "other", faction).length === 0;
