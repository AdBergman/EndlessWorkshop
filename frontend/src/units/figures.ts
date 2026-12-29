import type { ReactNode } from "react";
import type { Unit } from "@/game/unitTypes";
import { damage } from "@/game/unitWords";
import { critical } from "./columns";

/** One of the numbers of a unit. */
export interface Figure<U extends Unit = Unit> {
  title: string;
  /** The game's icon of it, by the name that its texts use. "" for a price, whose currencies have theirs. */
  icon: string;
  /** Undefined: not known. */
  words: (unit: U) => ReactNode;
  /** What two units are measured by. A range has two numbers, and a price one of each currency. */
  amounts: (unit: U) => number[] | undefined;
  /** For a number that a player wants low. */
  lessIsBetter?: true;
  /** Said beside it in a comparison, instead of the difference. */
  note?: (unit: U, criticalDamagePercent: number | null) => string | undefined;
}

const oneNumber = (title: string, icon: string, of: (unit: Unit) => number | null | undefined): Figure => ({
  title,
  icon,
  words: (unit) => of(unit) ?? undefined,
  amounts: (unit) => {
    const amount = of(unit);
    return amount == null ? undefined : [amount];
  },
});

/** Every number that a unit has, in the order of the table. */
export const figures: Figure[] = [
  oneNumber("Health", "Health", ({ combat }) => combat?.health),
  {
    title: "Damage",
    icon: "Damage",
    words: ({ combat }) => (combat ? damage(combat) : undefined),
    amounts: ({ combat }) => (combat ? [combat.damageMin, combat.damageMax] : undefined),
  },
  oneNumber("Defense", "Defense", ({ combat }) => combat?.defense),
  {
    ...oneNumber("Critical", "Focus", ({ combat }) => combat?.criticalChance),
    words: ({ combat }) => (combat ? critical(combat) : undefined),
    note: ({ combat }, percent) => (combat && combat.criticalChance > 0 && percent !== null ? `${(combat.damageMax * percent) / 100} Damage` : undefined),
  },
  oneNumber("Range", "AttackRange", ({ range }) => range),
  oneNumber("Move", "MovementPoints", ({ combat }) => combat?.movement),
  { ...oneNumber("Upkeep", "DustColored", ({ upkeep }) => upkeep), lessIsBetter: true },
];

/** Better in every number that it has, or as good and better in one. Undefined: nobody can say. */
export function isBetter<U extends Unit>({ amounts, lessIsBetter }: Figure<U>, one: U, other: U): boolean {
  const [mine, theirs] = [amounts(one), amounts(other)];
  if (!mine || !theirs) return false;
  const gains = mine.map((amount, index) => (amount - theirs[index]) * (lessIsBetter ? -1 : 1));
  return gains.every((gain) => gain >= 0) && gains.some((gain) => gain > 0);
}
