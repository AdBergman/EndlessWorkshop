import type { AddressChanges } from "@/app/useAddress";
import type { CustomFactionAnswer, TraitForSale } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { isAmong } from "../words";
import { pointsInWords, the, traitsOf, withTheFactions } from "./words";

export type Affinity = CustomFactionAnswer["affinities"][number];
type Roster = CustomFactionAnswer["rosters"][number];

/** What a player has put together so far. All of it stands in the address, so a link has it too. */
export interface OwnFaction {
  affinity?: Affinity;
  units?: Roster;
  battleAffinity?: CustomFactionAnswer["battleAffinities"][number];
  /** In the order of the table. */
  traits: TraitForSale[];
}

/** The values of the address that hold it. The first three name a faction of the game. */
const PLACES = ["affinity", "units", "battle", "take"];
export const NOTHING_CHOSEN: AddressChanges = Object.fromEntries(PLACES.map((place) => [place, null]));
/** For a link that leads somewhere else on the page. */
export const chosenIn = (params: URLSearchParams): AddressChanges => Object.fromEntries(PLACES.map((place) => [place, params.get(place)]));

export function ownFactionOf(answer: CustomFactionAnswer, params: URLSearchParams): OwnFaction {
  const keys = keysIn(params);
  return {
    affinity: answer.affinities.find(({ faction }) => faction.key === params.get("affinity")),
    units: answer.rosters.find(({ faction }) => faction.key === params.get("units")),
    battleAffinity: answer.battleAffinities.find(({ faction }) => faction?.key === params.get("battle")),
    traits: traitsOf(answer).filter(({ trait }) => keys.includes(trait.ref.key)),
  };
}

const keysIn = (params: URLSearchParams) => [...new Set(params.get("take")?.split(",") ?? [])];

/** As the address has it. */
export const taking = (traits: TraitForSale[]) => traits.map(({ trait }) => trait.ref.key).join(",");

/** What an old link has and the game has not. */
export function goneFrom(params: URLSearchParams, { affinity, units, battleAffinity, traits }: OwnFaction): string[] {
  const gone = keysIn(params).length - traits.length;
  return [
    ...(params.get("affinity") && !affinity ? ["The affinity of this link is not in the game any more."] : []),
    ...(params.get("units") && !units ? ["The Units of this link are not in the game any more."] : []),
    ...(params.get("battle") && !battleAffinity ? ["The Battle Affinity of this link is not in the game any more."] : []),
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

/** Whether an affinity can have these Units. Some need theirs. */
export const goWith = ({ onlyFor, notFor }: Roster, faction?: Ref): boolean =>
  onlyFor.length > 0 ? !!faction && isAmong(onlyFor, faction) : !faction || !isAmong(notFor, faction);

/**
 * What a player has and cannot have together: another affinity takes nothing away, and a link can hold anything.
 *
 * `without` takes it out of the address.
 */
export function conflictsIn(own: OwnFaction): { words: string; without: AddressChanges }[] {
  const ofTraits = own.traits.flatMap((choice) => {
    const { name } = choice.trait.ref;
    const shutOut = shutOutBy(choice, own.affinity);
    return [
      ...(shutOut ? [`${name} ${shutOut.why === "alreadyYours" ? "is already yours" : "cannot go"} with ${the(shutOut.affinity)}`] : []),
      ...(lacksItsAffinity(choice, own) ? [`${name} needs the affinity of ${withTheFactions(choice.onlyWith)}`] : []),
      ...traitsAgainst(choice, own).map((other) => `${name} cannot go with ${other.name}`),
    ].map((words) => ({ words, without: { take: taking(own.traits.filter((one) => one !== choice)) } }));
  });
  return [...unitsAgainst(own).map((words) => ({ words, without: { units: null } })), ...ofTraits];
}

function unitsAgainst({ affinity, units }: OwnFaction): string[] {
  if (!units || goWith(units, affinity?.faction)) return [];
  const { ref, onlyFor } = units;
  return [`${ref.name} ${affinity && onlyFor.length === 0 ? `cannot go with ${the(affinity.faction)}` : `need the affinity of ${withTheFactions(onlyFor)}`}`];
}

/** Traits that only this affinity can have, and only one of them: it has to have one. Empty as soon as a player has taken it. */
export function oneOfTheseIsMissing(answer: CustomFactionAnswer, { affinity, traits }: OwnFaction): Ref[] {
  const its = traitsOf(answer).filter((choice) => isOf(choice, affinity));
  const oneOf = its.filter(({ notWith }) => its.some(({ trait }) => isAmong(notWith, trait.ref)));
  return oneOf.some((choice) => traits.includes(choice)) ? [] : oneOf.map(({ trait }) => trait.ref);
}

/** What the game's own faction begins with, as far as a player can buy it. */
export function theGames(answer: CustomFactionAnswer, faction: string): AddressChanges {
  const affinity = answer.affinities.find((one) => one.faction.key === faction);
  const isIts = (part: { faction?: Ref }) => part.faction?.key === faction;
  const its = traitsOf(answer).filter((choice) => affinity && isAmong(choice.factions, affinity.faction) && !shutOutBy(choice, affinity));
  return {
    affinity: affinity && faction,
    units: answer.rosters.some(isIts) ? faction : null,
    battle: answer.battleAffinities.some(isIts) ? faction : null,
    take: taking(its),
  };
}

/** Whether a player has what the game's own faction has, no more and no less. */
export function isLikeTheGames(answer: CustomFactionAnswer, { affinity, units, battleAffinity, traits }: OwnFaction): boolean {
  if (!affinity) return false;
  const like = theGames(answer, affinity.faction.key);
  return (units?.faction.key ?? null) === like.units && (battleAffinity?.faction?.key ?? null) === like.battle && taking(traits) === like.take;
}

const lowest = (parts: { points: number }[]) => Math.min(...parts.map(({ points }) => points));
const sumOf = (traits: TraitForSale[]) => traits.reduce((sum, { points }) => sum + points, 0);

/** Units and a Battle Affinity count as soon as anything does: every faction has them. Until a player has chosen, the cheapest count. */
export function costOf({ points, rosters, battleAffinities }: CustomFactionAnswer, own: OwnFaction) {
  const { affinity, traits } = own;
  const units = own.units?.points ?? lowest(rosters);
  const battleAffinity = own.battleAffinity?.points ?? lowest(battleAffinities);
  const forTraits = sumOf(traits);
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
