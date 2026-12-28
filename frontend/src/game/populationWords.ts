import type { OtherMeal, Population } from "./factionTypes";
import { allOf } from "./words";

/* The same words for what a population needs and brings, on the pages of the factions and in the Codex. */

export const bonusesStay = "A bonus you have reached stays, even if you fall below the number later.";

/** "“on Artisans” and “on Scribes”: only while it works as one." */
export function workInWords(peoples: Population[]): string | undefined {
  const work = [...new Set(peoples.flatMap((people) => people.work))].map((name) => `“on\u00a0${name}”`);
  return work.length > 0 ? `${allOf(work)}: only while it works as one.` : undefined;
}

/** "4 Food each turn". Null: not known. */
export const mealOf = ({ eats }: Population) => eats && `${eats.amount} ${eats.of.name} each turn`;
export const eatsInWords = (people: Population) => (people.eats ? `Eats ${mealOf(people)}` : "What it eats is not known");

/** For a reader who has not said which faction he plays. */
export function otherMealsInWords(meals: OtherMeal[]): string | undefined {
  if (meals.length === 0) return undefined;
  const words = meals.map(({ faction, paidIn, into }) => {
    const what = into ? `turns into ${into.name}` : paidIn ? `costs as much ${paidIn.name} instead` : "eats nothing";
    return `with the ${faction.name} each ${what}`;
  });
  return `Not every faction feeds them: ${allOf(words)}.`;
}
