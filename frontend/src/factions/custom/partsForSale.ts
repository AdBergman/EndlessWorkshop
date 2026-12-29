import type { AddressChanges } from "@/app/useAddress";
import type { CustomFactionAnswer, TraitForSale } from "@/game/factionTypes";
import { search } from "@/game/sentences";
import type { Ref } from "@/game/types";
import { isAmong, isTechnologyFromTheStart } from "../words";
import { conflictsIn, goWith, taking, whyNotWithYours, type Affinity, type BattleAffinity, type Cost, type OwnFaction, type People, type Roster } from "./ownFaction";
import { rangeOf, the, withTheFactions } from "./words";

/** One row of the table: something that a player can take. One of the last five says what it is. */
export interface PartForSale {
  ref: Ref;
  points: number;
  /** Those of the game that begin with it. */
  factions: Ref[];
  affinity?: Affinity;
  units?: Roster;
  battleAffinity?: BattleAffinity;
  people?: People;
  trait?: TraitForSale;
}

export interface PartGroup {
  /** In the address. */
  id: string;
  title: string;
  note?: string;
  parts: PartForSale[];
}

/** All that a faction can be put together from: first what every faction has one of, then the traits in the groups of the game. */
export function groupsOf({ affinities, rosters, battleAffinities, peoples, groups }: CustomFactionAnswer): PartGroup[] {
  const price = (parts: { points: number }[]) => `${rangeOf(parts.map(({ points }) => points))} points`;
  return [
    {
      id: "affinity",
      title: "Affinity",
      note: `one, ${price(affinities)}`,
      parts: affinities.map((affinity) => ({ ref: affinity.faction, points: affinity.points, factions: [affinity.faction], affinity })),
    },
    {
      id: "units",
      title: "Units",
      note: `those of one faction, ${price(rosters)}`,
      parts: rosters.map((units) => ({ ref: units.ref, points: units.points, factions: [units.faction], units })),
    },
    {
      id: "battle",
      title: "Battle Affinity",
      note: `one, ${price(battleAffinities)}`,
      parts: battleAffinities.map((battleAffinity) => {
        const { trait, faction, points } = battleAffinity;
        return { ref: trait.ref, points, factions: faction ? [faction] : [], battleAffinity };
      }),
    },
    {
      id: "people",
      title: "Population",
      note: `one, ${price(peoples)}`,
      parts: peoples.map((people) => ({ ref: people.ref, points: people.points, factions: people.faction ? [people.faction] : [], people })),
    },
    ...groups.map(({ title, faction, traits }) => ({
      id: faction?.key ?? title,
      title: `Traits: ${faction?.name ?? title}`,
      note: noteOf(traits, faction),
      parts: traits.map((trait) => ({ ref: trait.trait.ref, points: trait.points, factions: trait.factions, trait })),
    })),
  ];
}

/** What is so for a whole group of traits. */
function noteOf(traits: TraitForSale[], faction?: Ref): string | undefined {
  if (traits.every(({ trait }) => isTechnologyFromTheStart(trait))) return "you start with it, and without the trait you research it";
  if (!faction) return traits.every(({ factions }) => factions.length === 0) ? "no faction of the game begins with one" : undefined;
  const bound = traits.filter(({ onlyWith }) => onlyWith.length > 0);
  return bound.length > 0 ? `${bound.length} only for ${withTheFactions(bound[0].onlyWith)}, the others for any affinity` : "for any affinity";
}

/** Whether the player has it. */
export function isMine({ affinity, units, battleAffinity, people, trait }: PartForSale, own: OwnFaction): boolean {
  if (trait) return own.traits.includes(trait);
  if (affinity) return affinity === own.affinity;
  if (people) return people === own.people;
  return units ? units === own.units : battleAffinity === own.battleAffinity;
}

/** What a press on its box changes in the address. Of all but the traits a player has one, so another takes its place. */
export function takingOf(part: PartForSale, own: OwnFaction): AddressChanges {
  const { affinity, units, battleAffinity, people, trait } = part;
  const isTaken = isMine(part, own);
  if (people) return { people: isTaken ? null : people.ref.key };
  if (affinity) return { affinity: isTaken ? null : affinity.faction.key };
  if (units) return { units: isTaken ? null : units.faction.key };
  if (battleAffinity) return { battle: isTaken ? null : (battleAffinity.faction?.key ?? null) };
  return { take: taking(isTaken ? own.traits.filter((one) => one !== trait) : [...own.traits, trait!]) };
}

interface Against {
  words: string[];
  /** It cannot be taken. Otherwise something else has to go when it is. */
  isLocked: boolean;
}

/** What is against taking it, whatever it costs. */
export function whatIsAgainst(part: PartForSale, own: OwnFaction): Against {
  const { affinity, units, battleAffinity, people, trait } = part;
  const isTaken = isMine(part, own);
  if (people) return { words: [], isLocked: false };
  const locked = (words: string[]): Against => ({ words, isLocked: !isTaken && words.length > 0 });
  if (trait) return locked(whyNotWithYours(trait, own));
  if (battleAffinity) return locked(battleAffinity.faction ? [] : ["A quest gives it. Whether you can choose it is Not known"]);
  if (units) {
    if (!own.affinity || goWith(units, own.affinity.faction)) return locked([]);
    return locked([units.onlyFor.length > 0 ? `Only with ${withTheFactions(units.onlyFor)}` : `Not with ${the(own.affinity.faction)}, your affinity`]);
  }
  const before = conflictsIn(own).map(({ words }) => words);
  const after = conflictsIn({ ...own, affinity }).map(({ words }) => words);
  return { words: after.filter((words) => !before.includes(words)), isLocked: false };
}

/** What of the table a player wants to see: all, what they have, or what they can still add. */
export function isShown(show: string | null, part: PartForSale, own: OwnFaction, cost: Cost): boolean {
  if (show === "mine") return isMine(part, own);
  if (show !== "fitting") return true;
  if (isMine(part, own) || whatIsAgainst(part, own).words.length > 0) return false;
  const { affinity, units, battleAffinity, people, points } = part;
  if ((affinity && own.affinity) || (units && own.units) || (battleAffinity && own.battleAffinity) || (people && own.people)) return false;
  // What gives points back can be taken with none left.
  return points <= Math.max(cost.left, 0);
}

/** The Units of an affinity that can have no others. */
export function onlyUnitsOf({ faction }: Affinity, { rosters }: CustomFactionAnswer): Roster | undefined {
  const allowed = rosters.filter((roster) => goWith(roster, faction));
  return allowed.length === 1 ? allowed[0] : undefined;
}

export const isAPart = (parts: PartForSale[], thing: Ref) =>
  isAmong(
    parts.filter(({ affinity }) => !affinity).map(({ ref }) => ref),
    thing,
  );

/** Looks into all that the table and the opened rows say. */
export function findParts(groups: PartGroup[], question: string) {
  const parts = groups.flatMap((group) => group.parts.map((part) => ({ part, title: group.title })));
  return search(question, parts, () => true, ({ part, title }) => {
    const { ref, factions, affinity, units, battleAffinity, people, trait } = part;
    const { onlySaid = [], technology } = trait ?? {};
    const named = [
      ...[ref, ...factions, ...(affinity?.brings ?? []), ...(affinity?.opens ?? []), ...(affinity?.closes ?? []).map(({ thing }) => thing)],
      ...[...(units?.onlyFor ?? []), ...(trait?.notWith ?? []), ...(trait?.onlyWith ?? []), ...(technology?.unlocks ?? [])],
      ...[...(trait?.closes ?? []).map(({ thing }) => thing), ...(trait?.notWithAffinity ?? []).map((one) => one.affinity)],
    ];
    const does = trait?.trait ?? battleAffinity?.trait;
    const text = affinity?.text ?? does?.text;
    return {
      name: ref.name,
      names: [...named.map(({ name }) => name), ...onlySaid.map(({ words }) => words), title],
      who: [ref.name],
      does: [
        {
          ref,
          effects: [
            ...[...(text ? [{ text }] : []), ...(affinity?.remark ? [{ text: affinity.remark }] : [])],
            ...[...((affinity ?? people ?? does)?.effects ?? []), ...(technology?.effects ?? [])],
            ...(does?.statuses ?? []).flatMap(({ effects }) => effects),
          ],
        },
      ],
    };
  });
}
