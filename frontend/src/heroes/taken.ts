import type { EquipmentAnswer } from "@/game/equipmentTypes";
import type { HeroAttribute } from "@/game/heroTypes";
import { plainText } from "@/game/plainText";
import type { EffectLine, Ref } from "@/game/types";
import type { CsvValue } from "@/parts/csv";
import type { KnownHero } from "./heroList";
import type { KnownItem } from "./itemList";
import { whereInWords } from "./itemPlaces";
import { rarityOf, typeOf } from "./itemWords";
import type { LearnedSkill } from "./skillList";
import { waysInWords } from "./words";

/* The rows of the three tables as a spreadsheet wants them: one value in each cell, and the keys of the game. */

const inOne = (lines: EffectLine[] = []) => lines.map(plainText).join("; ");
const percent = (chance: number | undefined) => chance && Number((chance * 100).toFixed(1));

export const heroRows = (heroes: KnownHero[], attributes: HeroAttribute[], faction: Ref | undefined): CsvValue[][] => [
  [
    ...["Key", "Hero", "Faction", "Class", "Unit class", ...attributes.map(({ ref }) => ref.name), "Health", "Health each level"],
    ...["Lowest Damage", "Highest Damage", "Damage each level", "Defense", "Critical %", "Range", "Move", "Councilor", "Council effect"],
    ...["Traits", "Trait effects", "Gear", "Source"],
  ],
  ...heroes.map((hero) => {
    const { ref, withGear, perLevel, councilor } = hero;
    return [
      ...[ref.key, ref.name, hero.faction?.name, hero.heroClass, hero.unitClass.name, ...attributes.map(({ number }) => withGear[number])],
      ...[withGear.health, perLevel.health, withGear.damageMin, withGear.damageMax, perLevel.damage, withGear.defense],
      ...[percent(withGear.criticalChance), hero.range, withGear.movement, councilor?.seat, inOne(councilor?.effects)],
      hero.traits.map(({ name }) => name).join("; "),
      inOne(hero.tellingTraits.flatMap(({ effects }) => effects)),
      hero.gear.map(({ name }) => name).join("; "),
      waysInWords(hero, faction).join("; "),
    ];
  }),
];

export const skillRows = (skills: LearnedSkill[]): CsvValue[][] => [
  ["Key", "Skill", "Level", "Heroes", "Use", "Effect", "Requires", "Replaced by"],
  ...skills.map(({ ref, level, learners, active, effects, needs, replacedBy }) => [
    ...[ref.key, ref.name, level, learners, active?.use, inOne(effects)],
    ...[needs, replacedBy].map((others) => others.map(({ name }) => name).join("; ")),
  ]),
];

export const itemRows = (
  items: KnownItem[],
  attributes: HeroAttribute[],
  loot: EquipmentAnswer["loot"],
  faction: Ref | undefined,
): CsvValue[][] => [
  [
    ...["Key", "Item", "Type", "Class", "Rarity", "Defense", ...attributes.map(({ ref }) => ref.name), "Health", "Lowest Damage"],
    ...["Highest Damage", "Critical %", "Move", "Range", "Abilities", "Keys of the abilities", "Effect", "Source", "Sell price (Dust)"],
  ],
  ...items.map((item) => {
    const { ref, heroClass, bonus, range, does, sale } = item;
    return [
      ...[ref.key, ref.name, typeOf(item), heroClass, rarityOf(item), bonus.defense, ...attributes.map(({ number }) => bonus[number])],
      ...[bonus.health, bonus.damageMin, bonus.damageMax, percent(bonus.criticalChance), bonus.movement, range],
      does.map(({ ref }) => ref.name).join("; "),
      does.map(({ ref }) => ref.key).join("; "),
      inOne(does.flatMap(({ effects }) => effects)),
      whereInWords(item, loot, faction).join("; "),
      sale ? (sale.dust ?? undefined) : undefined,
    ];
  }),
];
