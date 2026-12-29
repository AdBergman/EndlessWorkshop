/** The answer for the tab Equipment. The rules at the top of types.ts hold here too. */
import type { HeroNumbers } from "./heroTypes";
import type { Ability, Ref, Source, Text, ThingWithFiles } from "./types";

/** GET /api/game/equipment: everything this tab shows. */
export interface EquipmentAnswer {
  items: Item[];
  /** Every ability of these items, once. An item names them by Ref. */
  abilities: Ability[];
  /** Every place where some of them can be found, once. item.loot has their numbers here, from 0. */
  loot: LootPlace[];
  /** What the game says when a player changes or sells the equipment of a hero, in its own sentences. */
  rules: { wearing: Text[]; selling: Text[] };
}

/** Something that a hero wears, carries or uses up. */
export interface Item extends ThingWithFiles {
  ref: Ref;
  type: "accessory" | "armor" | "bow" | "consumable" | "exotic" | "oneHanded" | "pet" | "twoHanded";
  /** The only class of heroes that can wear it, by its name in HeroesAnswer.classes: "Archer" for every bow. Absent: every class can. */
  heroClass?: string;
  rarity: "common" | "uncommon" | "rare" | "legendary";
  /** What it adds to the numbers of the hero. Empty: nothing. */
  bonus: Partial<HeroNumbers>;
  /** Of a weapon, in tiles. */
  range?: number;
  /** Without the one that only sets the range. */
  abilities: Ref[];
  /**
   * Absent: it cannot be sold. dust is what a player gets for it, before the bonuses of the empire. No item can be bought: never call this
   * a price.
   */
  sale?: { dust: number | null };
  /** An empire can have it only once. */
  onePerEmpire?: true;
  /** Where it can be found, as numbers of places in the answer. In most places the game draws one of several items. */
  loot: number[];
  /** Every other way to get it. */
  sources: Source[];
  text?: Text;
}

export interface LootPlace {
  /** questCuriosity: only a quest or a story event puts this Curiosity on the map. */
  where: "battle" | "curiosity" | "fortress" | "questCuriosity";
  /** Of a Fortress: 1 to 3. */
  dangerLevel?: number;
  /** After a battle: the factions whose armies leave it. */
  against: Ref[];
  /** What has no page: the Curiosities, the Fortresses, or armies of no faction, such as "Bandits". */
  names: string[];
}
