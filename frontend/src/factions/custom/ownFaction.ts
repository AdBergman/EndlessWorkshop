import type { AddressChanges } from "@/app/useAddress";
import type { CustomFactionAnswer, TraitForSale } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { isAmong } from "../words";
import { pointsInWords, the, traitsOf, withTheFactions } from "./words";

export type Affinity = CustomFactionAnswer["affinities"][number];
export type Roster = CustomFactionAnswer["rosters"][number];

export type BattleAffinity = CustomFactionAnswer["battleAffinities"][number];
export type People = CustomFactionAnswer["peoples"][number];

/** What a player has put together so far. All of it stands in the address, so a link has it too. */
export interface OwnFaction {
  affinity?: Affinity;
  units?: Roster;
  battleAffinity?: BattleAffinity;
  people?: People;
  /** In the order of the table. */
  traits: TraitForSale[];
}

/** The values of the address that hold it. The first three name a faction of the game. */
const PLACES = ["affinity", "units", "battle", "people", "take"];
export const NOTHING_CHOSEN: AddressChanges = Object.fromEntries(PLACES.map((place) => [place, null]));
/** For a link that leads somewhere else on the page. */
export const chosenIn = (params: URLSearchParams): AddressChanges => Object.fromEntries(PLACES.map((place) => [place, params.get(place)]));

export function ownFactionOf(answer: CustomFactionAnswer, params: URLSearchParams): OwnFaction {
  const keys = keysIn(params);
  return {
    affinity: answer.affinities.find(({ faction }) => faction.key === params.get("affinity")),
    units: answer.rosters.find(({ faction }) => faction.key === params.get("units")),
    battleAffinity: answer.battleAffinities.find(({ faction }) => faction?.key === params.get("battle")),
    people: answer.peoples.find(({ ref }) => ref.key === params.get("people")),
    traits: traitsOf(answer).filter(({ trait }) => keys.includes(trait.ref.key)),
  };
}

/** Whether a player has begun. A link can also have only what is gone. */
export const hasBegun = (params: URLSearchParams): boolean => PLACES.some((place) => params.get(place));

const keysIn = (params: URLSearchParams) => [...new Set(params.get("take")?.split(",") ?? [])];

/** As the address has it. */
export const taking = (traits: TraitForSale[]) => traits.map(({ trait }) => trait.ref.key).join(",");

/** What an old link has and the game has not. */
export function goneFrom(params: URLSearchParams, { affinity, units, battleAffinity, people, traits }: OwnFaction): string[] {
  const gone = keysIn(params).length - traits.length;
  return [
    ...(params.get("affinity") && !affinity ? ["The affinity of this link is not in the game any more."] : []),
    ...(params.get("units") && !units ? ["The Units of this link are not in the game any more."] : []),
    ...(params.get("battle") && !battleAffinity ? ["The Battle Affinity of this link is not in the game any more."] : []),
    ...(params.get("people") && !people ? ["The Population of this link is not in the game any more."] : []),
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
    people: answer.peoples.find(isIts)?.ref.key ?? null,
    take: taking(its),
  };
}

/** Whether a player has what the game's own faction has, no more and no less. */
export function isLikeTheGames(answer: CustomFactionAnswer, { affinity, units, battleAffinity, people, traits }: OwnFaction): boolean {
  if (!affinity) return false;
  const like = theGames(answer, affinity.faction.key);
  return (
    (units?.faction.key ?? null) === like.units &&
    (battleAffinity?.faction?.key ?? null) === like.battle &&
    (people?.ref.key ?? null) === like.people &&
    taking(traits) === like.take
  );
}

const sumOf = (traits: TraitForSale[]) => traits.reduce((sum, { points }) => sum + points, 0);

/** Only of what a player has chosen: the faction that the game starts from has no Units and no Battle Affinity. */
export function costOf({ points }: CustomFactionAnswer, { affinity, units, battleAffinity, people, traits }: OwnFaction) {
  const forTraits = sumOf(traits);
  const used = [affinity, units, battleAffinity, people].reduce((sum, part) => sum + (part?.points ?? 0), forTraits);
  return { traits: forTraits, givenBack: sumOf(traits.filter((one) => one.points < 0)), used, left: points - used };
}

export type Cost = ReturnType<typeof costOf>;

/** "85 of 100 points, 15 left". */
export const usedInWords = ({ used, left }: { used: number; left: number }) =>
  `${pointsInWords(used)} of ${used + left} points, ${left < 0 ? `${-left} over` : `${left} left`}`;
