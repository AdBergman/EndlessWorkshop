import type { Item } from "@/game/equipmentTypes";
import type { HeroAttribute, HeroNumbers } from "@/game/heroTypes";

/* What the rows and the details of the equipment say in the same words. */

export type ItemType = Item["type"];

const typeWords: Record<ItemType, { one: string; many: string }> = {
  oneHanded: { one: "One-handed weapon", many: "One-handed weapons" },
  twoHanded: { one: "Two-handed weapon", many: "Two-handed weapons" },
  bow: { one: "Bow", many: "Bows" },
  exotic: { one: "Exotic weapon", many: "Exotic weapons" },
  armor: { one: "Armor", many: "Armor" },
  accessory: { one: "Accessory", many: "Accessories" },
  consumable: { one: "Consumable", many: "Consumables" },
  pet: { one: "Pet", many: "Pets" },
};

/** In the order of the page. */
export const itemTypes = Object.keys(typeWords) as ItemType[];
export const typeOf = ({ type }: Pick<Item, "type">) => typeWords[type].one;
export const severalOf = (type: ItemType) => typeWords[type].many;

const rarityWords: Record<Item["rarity"], string> = { legendary: "Legendary", rare: "Rare", uncommon: "Uncommon", common: "Common" };
/** The best first. */
export const rarities = Object.keys(rarityWords) as Item["rarity"][];
/** Close to those in the game. */
export const rarityColors: Record<Item["rarity"], string> = { legendary: "#edbe4f", rare: "#5fa8f5", uncommon: "#7bcf86", common: "#b9c4cd" };
export const rarityOf = ({ rarity }: Pick<Item, "rarity">) => rarityWords[rarity];

type OtherNumber = Exclude<keyof HeroNumbers, HeroAttribute["number"]>;
const numberWords: Record<OtherNumber, string> = {
  defense: "Defense",
  health: "Health",
  damageMin: "lowest Damage",
  damageMax: "highest Damage",
  criticalChance: "Critical",
  movement: "Move",
};

export interface Bonus {
  number: keyof HeroNumbers | "range";
  name: string;
  /** "+10". */
  amount: string;
}

/** What an item adds to the numbers of a hero, in the order of the page. */
export function bonusesOf({ bonus }: Item, attributes: HeroAttribute[]): Bonus[] {
  const names: { number: keyof HeroNumbers; name: string }[] = [
    ...Object.entries(numberWords).map(([number, name]) => ({ number: number as OtherNumber, name })),
    ...attributes.map(({ number, ref }) => ({ number, name: ref.name })),
  ];
  return names.flatMap((one) => {
    const amount = bonus[one.number];
    return amount ? { ...one, amount: signed(amount) } : [];
  });
}

const signed = (amount: number) => (amount < 0 ? `−${-amount}` : `+${amount}`);

/** "Bandits, Rebels or Stellars". */
export const oneOf = (names: string[]) => [names.slice(0, -1).join(", "), names.at(-1)].filter(Boolean).join(" or ");
