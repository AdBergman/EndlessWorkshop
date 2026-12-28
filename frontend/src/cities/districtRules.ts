import type { Adjacency, Building, District, DistrictLevel, LevelWeight } from "@/game/cityTypes";
import { erasToChoose } from "@/game/eras";
import { pictureOf, yieldsIn } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import type { Cost, MajorFaction, Ref, Text } from "@/game/types";
import { eraOf, isOfUse, isUnexplained, type Player } from "./cityList";

/* What the page works out about Districts. */

type Need = DistrictLevel["needs"][number];

/** The levels a faction can have beyond the first one. */
export const levelsOf = ({ levels }: District, faction?: MajorFaction): DistrictLevel[] =>
  levels.filter((level) => level.needs.some((need) => isFor(need, faction)));

/** Whether the game data leaves open that the second level can be reached at all. */
export const isLevel2Doubtful = ({ levels }: District, faction?: MajorFaction): boolean => {
  const needs = levels.find((level) => level.number === 2)?.needs.filter((need) => isFor(need, faction)) ?? [];
  return needs.length > 0 && needs.every((need) => need.notConfirmed);
};

/** What Districts need for a level. It is nearly the same for all of them, so the page says it once. The most frequent first. */
export function usualNeeds(districts: District[], number: number, faction?: MajorFaction): Need[] {
  const byWords = new Map<string, Need[]>();
  for (const need of districts.flatMap((district) => levelsOf(district, faction))) {
    if (need.number !== number) continue;
    for (const one of need.needs.filter((some) => isFor(some, faction))) {
      const words = `${one.amount} ${one.of?.key}`;
      byWords.set(words, [...(byWords.get(words) ?? []), one]);
    }
  }
  return [...byWords.values()]
    .sort((a, b) => b.length - a.length)
    .map((same) => ({
      ...same[0],
      onlyFor: same.some((need) => need.onlyFor.length === 0) ? [] : different(same.flatMap((need) => need.onlyFor)),
    }));
}

/** Each only once. */
export const different = (things: Ref[]) => [...new Map(things.map((thing) => [thing.key, thing])).values()];

/** What counts as more than one District when another one levels up, for a faction that can have it. */
export const weightsFor = (weights: LevelWeight[], { faction, canHave }: Player): LevelWeight[] =>
  weights.filter((weight) => faction && isFor(weight, faction) && (!weight.district || canHave(weight.district)));

/** Who builds a District that no City builds. Such a District has no price. */
export const builderOf = (district: District): string | undefined =>
  isUnexplained(district) ? "Not known: the game data does not say how it comes about" : district.builtBy;

const wordsOf = (text: Text) => text.map((piece) => piece.text ?? "").join("").replace(/\s+/g, " ").trim();

/** What a District gives for each level that it has, and the lines that this leaves over. */
export function perLevel({ effects, yields }: Building) {
  const amounts = yields.flatMap(({ of, amount, when, perLevel }) => (perLevel && amount !== undefined ? { of, amount, when } : []));
  const isAmount = ({ text }: Building["effects"][number]) =>
    amounts.some(
      ({ of, amount, when = "" }) =>
        wordsOf(text).startsWith(`+${amount} `) &&
        wordsOf(text).endsWith(when) &&
        text.some((piece) => piece.icon === pictureOf(of)),
    );
  return { amounts, others: effects.filter((line) => !isAmount(line)) };
}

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
const isAlone = ({ limit }: Building) => limit === "onePerEmpire";

/** Whether a faction can have one of the neighbours, and has a use for what it gives. */
export const isOfUseToo = ({ of, beside }: Adjacency, player: Player) =>
  beside.some(({ districts }) => isOfUse(player, districts, of ? [of] : []));

/** For a line that counts once. */
export const secondInWords = ({ amount = 0 }: Adjacency, names: string) =>
  `A second ${names} ${amount < 0 ? "takes no more" : "adds nothing"}`;

/** What one District gives to another that stands beside it. */
export interface Given {
  to: District;
  line: Adjacency;
  /** Only from this level on. */
  fromLevel?: number;
}

/** The lines of the others that name a District as their neighbour, turned round: what it gives to them. */
export function givesTo(district: District, districts: District[], faction?: MajorFaction): Given[] {
  const { building } = district;
  const highest = Math.max(1, ...levelsOf(district, faction).map(({ number }) => number));
  return districts
    .filter((to) => canStandTogether(building, to.building))
    .flatMap((to) =>
      to.adjacency.flatMap((line) => {
        const counts = line.beside.find(
          (one) => (one.fromLevel ?? 1) <= highest && one.districts.some((ref) => ref.key === building.ref.key),
        );
        return counts ? { to, line, fromLevel: counts.fromLevel } : [];
      }),
    );
}

/** What others need of this District beside them for a level: "Level 2 with 1 Matriarch's Eye". */
export interface LevelForOthers {
  number: number;
  need: Need;
  of: Ref[];
}

export function levelsForOthers({ building }: District, districts: District[], faction?: MajorFaction): LevelForOthers[] {
  const found: LevelForOthers[] = [];
  for (const one of districts.filter((other) => canStandTogether(building, other.building))) {
    for (const { number, needs } of levelsOf(one, faction)) {
      for (const need of needs.filter(({ of, ...who }) => of?.key === building.ref.key && isFor(who, faction))) {
        const same = found.find(
          (known) => known.number === number && known.need.amount === need.amount && known.need.notConfirmed === need.notConfirmed,
        );
        if (same) same.of.push(one.building.ref);
        else found.push({ number, need, of: [one.building.ref] });
      }
    }
  }
  return found;
}

/** Some faction can have both. */
export const canStandTogether = (one: Building, other: Building) =>
  !(isAlone(one) && one === other) && (one.onlyFor.length === 0 || one.onlyFor.some((faction) => isFor(other, faction)));

/** The improvements with something for a District, and what that is. The earliest first. */
export const improvementsFor = ({ building: { ref } }: District, improvements: Building[], player: Player) =>
  improvements
    .filter((improvement) => isFor(improvement, player.faction))
    .map((improvement) => ({
      improvement,
      lines: improvement.effects.filter(
        ({ text, districts }) => districts.some(({ key }) => key === ref.key) && isOfUse(player, districts, yieldsIn(text)),
      ),
      era: eraOf({ building: improvement }, player.faction),
    }))
    .filter(({ lines }) => lines.length > 0)
    .sort((a, b) => (a.era ?? erasToChoose + 1) - (b.era ?? erasToChoose + 1));

/** Whether its rules for a place, beside those that the game has words for, are those that most Districts have. */
export function hasUsualPlace(district: District, districts: District[]): boolean {
  const rulesOf = ({ placement }: District) => JSON.stringify(placement.filter((rule) => !rule.byGame));
  const amountWith = (rules: string) => districts.filter((other) => rulesOf(other) === rules).length;
  const own = amountWith(rulesOf(district));
  return own > 1 && districts.every((other) => amountWith(rulesOf(other)) <= own);
}

/** What the first three of a District cost in a City that has no others. Undefined when their price stays or the game allows no second one. */
export function firstPrices({ grows }: Cost, { limit }: Building): number[] | undefined {
  if (!grows || limit === "onePerCity" || limit === "onePerEmpire" || limit === "onePerWorld") return undefined;
  const step = grows.by.filter((part) => part.itself).reduce((sum, part) => sum + part.amount, 0);
  return step > 0 ? [0, 1, 2].map((before) => grows.from + before * step) : undefined;
}
