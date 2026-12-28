import type { CustomFactionAnswer, TraitForSale } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { isAmong } from "../words";
import { pointsInWords, the, traitsOf, withTheFactions } from "./words";

export type Affinity = CustomFactionAnswer["affinities"][number];

/** What a player has put together so far. All of it stands in the address, so a link has it too. */
export interface OwnFaction {
  affinity?: Affinity;
  /** In the order of the table. */
  traits: TraitForSale[];
}

export function ownFactionOf(answer: CustomFactionAnswer, params: URLSearchParams): OwnFaction {
  const keys = keysIn(params);
  return {
    affinity: answer.affinities.find(({ faction }) => faction.key === params.get("affinity")),
    traits: traitsOf(answer).filter(({ trait }) => keys.includes(trait.ref.key)),
  };
}

const keysIn = (params: URLSearchParams) => [...new Set(params.get("take")?.split(",") ?? [])];

/** As the address has it. */
export const taking = (traits: TraitForSale[]) => traits.map(({ trait }) => trait.ref.key).join(",");

/** What an old link has and the game has not. */
export function goneFrom(params: URLSearchParams, { affinity, traits }: OwnFaction): string[] {
  const gone = keysIn(params).length - traits.length;
  return [
    ...(params.get("affinity") && !affinity ? ["The affinity of this link is not in the game any more."] : []),
    ...(gone === 1 ? ["One trait of this link is not in the game any more."] : []),
    ...(gone > 1 ? [`${gone} traits of this link are not in the game any more.`] : []),
  ];
}

const isOf = ({ onlyWith }: TraitForSale, affinity?: Affinity) => !!affinity && isAmong(onlyWith, affinity.faction);
const shutOutBy = ({ notWithAffinity }: TraitForSale, affinity?: Affinity) =>
  notWithAffinity.find((one) => one.affinity.key === affinity?.faction.key);
const traitsAgainst = ({ notWith }: TraitForSale, { traits }: OwnFaction) => traits.map(({ trait }) => trait.ref).filter((ref) => isAmong(notWith, ref));
const lacksItsAffinity = (choice: TraitForSale, { affinity }: OwnFaction) => choice.onlyWith.length > 0 && !isOf(choice, affinity);

/** Why a player cannot take it, for its row. Empty: nothing is against it, whatever it costs. */
export function whyNotWithYours(choice: TraitForSale, own: OwnFaction): string[] {
  const shutOut = shutOutBy(choice, own.affinity);
  return [
    ...(shutOut ? [`${shutOut.why === "alreadyYours" ? "Already yours" : "Not"} with ${the(shutOut.affinity)}, your affinity`] : []),
    ...(lacksItsAffinity(choice, own) ? [`Only with ${withTheFactions(choice.onlyWith)}`] : []),
    ...traitsAgainst(choice, own).map(({ name }) => `Not with ${name}, which you have`),
  ];
}

/** What a player has and cannot have together: another affinity takes no tick away, and a link can hold anything. */
export function conflictsIn(own: OwnFaction): { choice: TraitForSale; words: string }[] {
  return own.traits.flatMap((choice) => {
    const { name } = choice.trait.ref;
    const shutOut = shutOutBy(choice, own.affinity);
    return [
      ...(shutOut ? [`${name} ${shutOut.why === "alreadyYours" ? "is already yours" : "cannot go"} with ${the(shutOut.affinity)}`] : []),
      ...(lacksItsAffinity(choice, own) ? [`${name} needs the affinity of ${withTheFactions(choice.onlyWith)}`] : []),
      ...traitsAgainst(choice, own).map((other) => `${name} cannot go with ${other.name}`),
    ].map((words) => ({ choice, words }));
  });
}

/** Traits that only this affinity can have, and only one of them: it has to have one. Empty as soon as a player has taken it. */
export function oneOfTheseIsMissing(answer: CustomFactionAnswer, { affinity, traits }: OwnFaction): Ref[] {
  const its = traitsOf(answer).filter((choice) => isOf(choice, affinity));
  const oneOf = its.filter(({ notWith }) => its.some(({ trait }) => isAmong(notWith, trait.ref)));
  return oneOf.some((choice) => traits.includes(choice)) ? [] : oneOf.map(({ trait }) => trait.ref);
}

/** What the game's own faction begins with, as far as a player can buy it. */
export const traitsLike = (answer: CustomFactionAnswer, affinity: Affinity): TraitForSale[] =>
  traitsOf(answer).filter((choice) => isAmong(choice.factions, affinity.faction) && !shutOutBy(choice, affinity));

/** Whether a player has what the game's own faction has, no more and no less. */
export const isLikeTheGames = (answer: CustomFactionAnswer, { affinity, traits }: OwnFaction): boolean =>
  !!affinity && taking(traits) === taking(traitsLike(answer, affinity));

const lowest = (parts: { points: number }[]) => Math.min(...parts.map(({ points }) => points));
const sumOf = (traits: TraitForSale[]) => traits.reduce((sum, { points }) => sum + points, 0);

/** Units and a Battle Affinity count as soon as anything does: every faction has them, and one costs as much as another. */
export function costOf({ points, rosters, battleAffinities }: CustomFactionAnswer, { affinity, traits }: OwnFaction) {
  const [units, battleAffinity, forTraits] = [lowest(rosters), lowest(battleAffinities), sumOf(traits)];
  const used = (affinity?.points ?? 0) + units + battleAffinity + forTraits;
  return { units, battleAffinity, traits: forTraits, givenBack: sumOf(traits.filter((one) => one.points < 0)), used, left: points - used };
}

/** "85 of 100 used, 15 left". */
export const usedInWords = ({ used, left }: { used: number; left: number }) =>
  `${pointsInWords(used)} of ${used + left} used, ${left < 0 ? `${-left} ${left === -1 ? "point" : "points"} too many` : `${left} left`}`;

/** What of the table a player wants to see. */
export function isShown(show: string | null, choice: TraitForSale, own: OwnFaction, left: number): boolean {
  const isMine = own.traits.includes(choice);
  if (show === "mine") return isMine;
  // One that costs nothing or gives points back can be taken with none left.
  return show !== "fitting" || (!isMine && whyNotWithYours(choice, own).length === 0 && choice.points <= Math.max(left, 0));
}
