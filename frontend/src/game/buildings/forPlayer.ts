import type { Adjacency, Building, BuildingLine, District, Yield } from "@/game/cityTypes";
import { isFor } from "@/game/isFor";
import type { MajorFaction, Ref, YieldKind } from "@/game/types";

/* What a building is worth to whom a page is for. Every page asks here, so all of them say the same. */

/** For whom the lines are read. Without a faction every line counts. */
export interface Player {
  faction?: MajorFaction;
  canHave: (district: Ref) => boolean;
}

/** @param districts all of the game */
export const playerOf = (faction: MajorFaction | undefined, districts: District[]): Player => ({
  faction,
  canHave: ({ key }) => {
    const district = districts.find(({ building }) => building.ref.key === key);
    return !district || isFor(district.building, faction);
  },
});

/** A line that gives only what the faction has no use for. */
export const isWasted = (kinds: YieldKind[], faction: MajorFaction | undefined): boolean =>
  kinds.length > 0 && kinds.every((kind) => faction?.noUseFor.includes(kind));

/** A faction gets nothing from a line that needs Districts it cannot have, or that is wasted. */
export const isOfUse = ({ faction, canHave }: Player, districts: Ref[], kinds: YieldKind[]): boolean =>
  !isWasted(kinds, faction) && (districts.length === 0 || districts.some(canHave));

/** The faction begins with a trait that takes the line away. */
export const isTakenAway = ({ notFor }: BuildingLine, faction: MajorFaction | undefined): boolean =>
  notFor?.some(({ key }) => key === faction?.key) ?? false;

/** What it gives of one yield. */
export const yieldsOf = (building: Building, kind: YieldKind, player: Player): Yield[] =>
  building.yields.filter(({ of, districts }) => of === kind && isOfUse(player, districts, [of]));

/** Whether a faction can have one of the neighbours, and has a use for what it gives. */
export const isOfUseToo = ({ of, beside }: Adjacency, player: Player) =>
  beside.some(({ districts }) => isOfUse(player, districts, of ? [of] : []));

export interface Neighbour {
  name: string;
  district?: Ref;
}

/** "Works", or "Lake", "Coastal Water" and "Ocean": what can stand beside a District. For a faction those that it can have, by their own names. */
export function neighboursOf(building: Building, { beside }: Adjacency, player: Player): Neighbour[] {
  const possible = beside.filter(({ districts }) => isOfUse(player, districts, []));
  return (possible.length > 0 ? possible : beside).flatMap(({ name, districts, fromLevel }): Neighbour[] => {
    // Nearly every District gets to a higher level, so the words of the game say more than their names.
    if (fromLevel) return [{ name }];
    // The one that the word names comes first.
    const inOrder = districts.toSorted((a, b) => Number(b.name === name) - Number(a.name === name));
    const own = player.faction ? inOrder.filter((one) => player.canHave(one) && !(isAlone(building) && one.key === building.ref.key)) : [];
    return own.length > 0 ? own.map((district) => ({ name: district.name, district })) : [{ name, district: inOrder[0] }];
  });
}

/** An empire has one of it, so it never stands beside another. */
export const isAlone = ({ limit }: Building) => limit === "onePerEmpire";
