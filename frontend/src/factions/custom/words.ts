import type { CustomFactionAnswer, TraitForSale } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { allOf, anyOf } from "@/game/words";
import { isAmong } from "../words";

export const traitsOf = ({ groups }: CustomFactionAnswer): TraitForSale[] => groups.flatMap(({ traits }) => traits);

/** "10 to 20", or "10" when all cost the same. */
export function rangeOf(prices: number[]): string {
  const [lowest, highest] = [Math.min(...prices), Math.max(...prices)];
  return lowest === highest ? pointsInWords(lowest) : `${pointsInWords(lowest)} to ${pointsInWords(highest)}`;
}

/** With a real minus. */
export const pointsInWords = (points: number) => `${points}`.replace("-", "−");

/** What is left for traits when an affinity, Units and a Battle Affinity are paid. */
export function leftForTraits({ points, affinities, rosters, battleAffinities }: CustomFactionAnswer): string {
  const prices = [affinities, rosters, battleAffinities].map((parts) => parts.map((part) => part.points));
  const left = (pick: (...prices: number[]) => number) => points - prices.reduce((sum, some) => sum + pick(...some), 0);
  return rangeOf([left(Math.max), left(Math.min)]);
}

/** Every name of a faction can stand behind it. */
export const the = ({ name }: Ref) => `the ${name}`;
export const withTheFactions = (factions: Ref[]) => anyOf(factions.map(the));

type ShutOut = TraitForSale["notWithAffinity"][number];

/** What goes after the names of the affinities. */
function whyNot({ why, era }: ShutOut): string {
  if (why === "never") return "never has it";
  if (why === "ownVersion") return `cannot start with it, researches a version of its own in Era\u00a0${era}`;
  return why === "later" ? `researches it in Era\u00a0${era}` : "cannot have it";
}

/**
 * The affinities that a trait cannot go with. Where that are most of them, the others are said instead.
 *
 * @param all the affinities that there are
 */
export function affinitiesInWords({ notWithAffinity, onlyWith }: TraitForSale, all: Ref[]): string[] {
  if (onlyWith.length > 0) return [`Only with ${withTheFactions(onlyWith)}`];
  const left = all.filter((one) => !isAmong(notWithAffinity.map(({ affinity }) => affinity), one));
  const yours = notWithAffinity.filter(({ why }) => why === "alreadyYours");
  const reasons = Map.groupBy(notWithAffinity.filter((one) => !yours.includes(one)), whyNot);
  if (left.length < notWithAffinity.length) {
    const isOne = reasons.size === 1;
    return [`Only with ${withTheFactions(left)}`, ...[...reasons].map(([why, some]) => `${isOne ? "Any other" : namesOf(some)}: ${why}`)];
  }
  return [...yours.map(({ affinity }) => `Already yours with ${the(affinity)}`), ...[...reasons].map(([why, some]) => `${namesOf(some)}: ${why}`)];
}
const namesOf = (some: ShutOut[]) => allOf(some.map(({ affinity }) => affinity.name));

/** The traits that nobody with this affinity can buy, because it brings the same. */
export const broughtBy = (faction: Ref, traits: TraitForSale[]): Ref[] =>
  traits
    .filter(({ notWithAffinity }) => notWithAffinity.some(({ affinity, why }) => why === "alreadyYours" && affinity.key === faction.key))
    .map(({ trait }) => trait.ref);
