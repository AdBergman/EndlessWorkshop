import type { CustomFactionAnswer, TraitForSale } from "@/game/factionTypes";
import { search } from "@/game/sentences";
import type { Ref } from "@/game/types";
import { allOf, anyOf } from "@/game/words";
import { isAmong } from "../words";

export const traitsOf = ({ groups }: CustomFactionAnswer): TraitForSale[] => groups.flatMap(({ traits }) => traits);

/** Looks into all that the table says. */
export function findTraits(answer: CustomFactionAnswer, question: string) {
  return search(question, traitsOf(answer), () => true, (one) => {
    const { trait, factions, notWith, onlyWith, notWithAffinity, closes } = one;
    const { title, faction } = answer.groups.find(({ traits }) => traits.includes(one))!;
    const named = [trait.ref, ...factions, ...notWith, ...onlyWith, ...closes, ...notWithAffinity.map(({ affinity }) => affinity)];
    return {
      name: trait.ref.name,
      names: [...named.map(({ name }) => name), faction?.name ?? title],
      who: [trait.ref.name],
      does: [
        {
          ref: trait.ref,
          effects: [...(trait.text ? [{ text: trait.text }] : []), ...trait.effects, ...trait.statuses.flatMap(({ effects }) => effects)],
        },
      ],
    };
  });
}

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
const the = ({ name }: Ref) => `the ${name}`;
export const withTheFactions = (factions: Ref[]) => anyOf(factions.map(the));

type ShutOut = TraitForSale["notWithAffinity"][number];

/** What goes after the names of the affinities. */
function whyNot({ why, era }: ShutOut): string {
  if (why === "never") return "never has it";
  return why === "later" ? `cannot start with it, comes in Era\u00a0${era}` : "cannot have it";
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

/** "It brings Serfdom and Beyond Biology, so you cannot buy Serfdom." */
export function broughtInWords({ faction, brings }: CustomFactionAnswer["affinities"][number], traits: TraitForSale[]): string | undefined {
  if (brings.length === 0) return undefined;
  const isYours = ({ affinity, why }: ShutOut) => why === "alreadyYours" && affinity.key === faction.key;
  const notForSale = traits.filter(({ notWithAffinity }) => notWithAffinity.some(isYours)).map(({ trait }) => trait.ref.name);
  return `Brings ${allOf(brings.map(({ name }) => name))}${notForSale.length > 0 ? `, so you cannot buy ${anyOf(notForSale)}` : ""}.`;
}
