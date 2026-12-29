import type { EffectLine, Ref } from "./types";
import type { ClassBonus, Fight } from "./unitTypes";
import { textInWords } from "./words";

/** In the address, for Heroes: they are no class. */
export const heroes = "hero";

/** The classes that a class does more or takes more Damage with. */
export interface Against {
  percent: number;
  /** None: it is about Heroes. */
  classes: Ref[];
}

const has = (classes: Ref[], { key }: Ref) => classes.some((one) => one.key === key);

export const goodAgainst = (unitClass: Ref, bonuses: ClassBonus[]): Against[] =>
  bonuses.filter(({ by }) => has(by, unitClass)).map(({ percent, against }) => ({ percent, classes: against }));

export const weakAgainst = (unitClass: Ref, bonuses: ClassBonus[]): Against[] =>
  bonuses.filter(({ against }) => has(against, unitClass)).map(({ percent, by }) => ({ percent, classes: by }));

/** What a class loses of its Damage with an enemy beside it, below 0. */
export const lossBesideEnemy = (unitClass: Ref, { besideEnemy }: Pick<Fight, "besideEnemy">) =>
  besideEnemy && has(besideEnemy.classes, unitClass) ? besideEnemy.damage : 0;

/** @param foe the key of a class, or heroes */
export const isGoodAgainst = (unitClass: Ref, foe: string, bonuses: ClassBonus[]) =>
  goodAgainst(unitClass, bonuses).some(({ classes }) => (foe === heroes ? classes.length === 0 : classes.some(({ key }) => key === foe)));

/** The classes that no class has a bonus against. None as long as nobody knows the bonuses. */
export const nobodysTarget = (classes: Ref[], bonuses: ClassBonus[]) =>
  bonuses.length === 0 ? [] : classes.filter((one) => weakAgainst(one, bonuses).length === 0);

/** The text of a class names only some of the classes that it is good against. All of them stand under "Good against". */
export function withoutBonuses(effects: EffectLine[]): EffectLine[] {
  const says = (index: number, words: RegExp) => words.test(textInWords(effects[index]?.text ?? []));
  const isBonus = (index: number) => says(index, /^When attacking an? .+ Unit:$/) && says(index + 1, /^Adds \d+%\s+Damage$/);
  return effects.filter((_, index) => !isBonus(index) && !isBonus(index - 1));
}
