import type { AddressChanges } from "@/app/useAddress";
import type { EquipmentAnswer, Item, LootPlace } from "@/game/equipmentTypes";
import type { Hero, HeroAttribute, HeroesAnswer } from "@/game/heroTypes";
import { isFor } from "@/game/isFor";
import { search, type SearchResult } from "@/game/sentences";
import type { Ability, Ref, Source } from "@/game/types";
import { majorFactions } from "./heroList";
import { whereInWords } from "./itemPlaces";
import { bonusesOf, itemTypes, rarities, rarityOf, severalOf, typeOf, type ItemType } from "./itemWords";
import { plural } from "./words";

/** An item with what the answer says about its abilities elsewhere. */
export interface KnownItem extends Item {
  /** What always works stands first. */
  does: Ability[];
}

export const knownItems = ({ items, abilities }: EquipmentAnswer): KnownItem[] =>
  items.map((item) => ({
    ...item,
    does: item.abilities
      .flatMap(({ key }) => abilities.find(({ ref }) => ref.key === key) ?? [])
      .sort((a, b) => Number(a.active !== undefined) - Number(b.active !== undefined)),
  }));

/** What every item of a type does. The heading of the type says it once. */
export function sharedBy(items: KnownItem[], type: ItemType): Ability[] {
  const all = items.filter((item) => item.type === type);
  return all.length > 1 ? all[0].does.filter((ability) => all.every(({ does }) => does.includes(ability))) : [];
}

/** The item of a type that most heroes of a class wear when they come. */
export function usualStart(items: KnownItem[], heroes: Hero[], { type, heroClass }: Pick<Item, "type" | "heroClass">): KnownItem | undefined {
  const own = heroes.filter((hero) => hero.heroClass === heroClass);
  return items.find(
    (item) => item.type === type && own.filter(({ gear }) => gear.some(({ key }) => key === item.ref.key)).length > own.length / 2,
  );
}

/** Every way to get it is for another faction. */
export const isOnlyForOthers = ({ loot, sources }: Item, faction: Ref | undefined) =>
  loot.length === 0 && sources.length > 0 && !sources.some((source) => isFor(source, faction));

/** Every filter of the items in the address, empty. */
export const noItemFilters: AddressChanges = { q: null, faction: null, class: null, type: null, rarity: null, with: null, pets: null };

/** What passes the filters, and what the search finds only without them. A faction is none of them: it only makes a group. */
export function findItems(
  items: KnownItem[],
  params: URLSearchParams,
  { faction, attributes, loot }: { faction?: Ref; attributes: HeroAttribute[]; loot: LootPlace[] },
): SearchResult<KnownItem> {
  const [heroClass, type, rarity, ability] = ["class", "type", "rarity", "with"].map((name) => params.get(name));
  return search(
    params.get("q") ?? "",
    items,
    (item) =>
      (!heroClass || !item.heroClass || item.heroClass === heroClass) &&
      (!type || item.type === type) &&
      (!rarity || item.rarity === rarity) &&
      (!ability || item.abilities.some(({ key }) => key === ability)),
    (item) => {
      const who = [item.ref.name, typeOf(item), rarityOf(item), item.heroClass ? plural(item.heroClass) : ""];
      return {
        name: item.ref.name,
        who,
        names: [
          ...who,
          item.range === undefined ? "" : `Range ${item.range}`,
          ...bonusesOf(item, attributes).map(({ amount, name }) => `${amount} ${name}`),
          ...item.does.flatMap(({ ref, active }) => [ref.name, active ? "Active" : ""]),
          ...whereInWords(item, loot, faction),
        ],
        does: item.does,
      };
    },
  );
}

/** The list of an address. */
export function itemsFor(answer: EquipmentAnswer, { heroes, attributes }: Pick<HeroesAnswer, "heroes" | "attributes">, params: URLSearchParams) {
  const items = knownItems(answer);
  const faction = majorFactions(heroes).find(({ key }) => key === params.get("faction"));
  return { items, faction, result: findItems(items, params, { faction, attributes, loot: answer.loot }) };
}

export interface ItemGroup {
  id: string;
  title: string;
  /** Absent: of several types, only for other factions. */
  type?: ItemType;
  items: KnownItem[];
}

/** By type, and last what the chosen faction cannot get by itself. */
export function groupsOfItems(items: KnownItem[], faction: Ref | undefined): ItemGroup[] {
  const others = items.filter((item) => isOnlyForOthers(item, faction));
  const groups: ItemGroup[] = itemTypes.map((type) => ({
    id: type,
    title: severalOf(type),
    type,
    items: items.filter((item) => item.type === type && !others.includes(item)),
  }));
  const ofOthers = { id: "others", title: onlyFrom(others, "other factions"), items: others };
  const isPets = ({ type }: ItemGroup) => type === "pet";
  return [...groups.filter((group) => !isPets(group)), ofOthers, ...groups.filter(isPets)].filter((group) => group.items.length > 0);
}

const severalWays: Partial<Record<Source["way"], string>> = { quest: "quests", event: "events", technology: "technologies" };

/** "Only from quests of other factions", "Only from quests and events of Tahuks". */
export function onlyFrom(items: Item[], whom: string): string {
  const ways = items.flatMap(({ sources }) => sources.map(({ way }) => way));
  if (ways.some((way) => !severalWays[way])) return `Only for ${whom}`;
  const words = Object.entries(severalWays).flatMap(([way, several]) => (ways.includes(way as Source["way"]) ? several : []));
  return `Only from ${words.join(" and ")} of ${whom}`;
}

/** The best first, then by name. */
export const itemsInPageOrder = (items: KnownItem[]) =>
  items.toSorted((a, b) => rarities.indexOf(a.rarity) - rarities.indexOf(b.rarity) || a.ref.name.localeCompare(b.ref.name, "en"));
