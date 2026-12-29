import { ShortPrice } from "@/game/ShortPrice";
import type { Cost } from "@/game/types";
import type { Figure } from "@/game/units/figures";
import { firstEraOf, priceAt, wholePrice, type PathUnit } from "@/game/units/paths";

/**
 * What units cost in an Era, for the numbers of a comparison: the price that the table has, and what all steps cost together.
 * One that comes later has the prices of the first Era in which it can be had, and says so.
 */
export function priceFigures(compared: PathUnit[], chosenEra: number): Figure<PathUnit>[] {
  const eraOf = (unit: PathUnit) => Math.max(chosenEra, firstEraOf(unit));
  const price = (title: string, costsIn: (unit: PathUnit, era: number) => Cost[]): Figure<PathUnit> => {
    // What is not confirmed stands in the details of the unit, with that doubt.
    const costsOf = (unit: PathUnit) => costsIn(unit, eraOf(unit)).filter((cost) => !cost.notConfirmed);
    const currencies = [...new Set(compared.flatMap(costsOf).map(({ currency }) => currency.key))];
    return {
      title,
      icon: "",
      words: (unit) => (costsOf(unit).length > 0 ? <ShortPrice costs={costsOf(unit)} /> : undefined),
      // 300 Industry are neither more nor less than 200 Dust: a price is better when it is less of one thing and not more of another.
      lessIsBetter: true,
      amounts: (unit) => {
        const costs = costsOf(unit);
        if (costs.length === 0 || costs.some(({ amount }) => amount === undefined)) return undefined;
        return currencies.map((key) => costs.find(({ currency }) => currency.key === key)?.amount ?? 0);
      },
      // No difference beside it: most prices have several numbers.
      note: () => undefined,
    };
  };
  const last: Figure<PathUnit> = {
    ...price("Price", priceAt),
    // Once for both lines.
    note: (unit) => (eraOf(unit) > chosenEra ? `from Era ${eraOf(unit)}` : undefined),
  };
  return compared.some(({ path }) => path.length > 1) ? [last, price("All steps", ({ path }, era) => wholePrice(path, era))] : [last];
}
