import type { Cost } from "./types";

/** How much, in words: "1,152", or the rule in brackets when the price depends on what the player has built. */
export const amountInWords = ({ amount, rule }: Cost) => amount?.toLocaleString("en") ?? `(${rule})`;

/** "400 Dust · 20 Titanium". A line may break between two prices, but not inside one. */
export const priceInWords = (costs: Cost[]) =>
  costs.map((cost) => `${amountInWords(cost)}\u00a0${cost.currency.name}`).join("\u00a0· ");

/** What the first one costs. A price of its own is just that; one worked out from what stands in the City is the lowest. */
export const firstPrice = ({ amount, grows }: Cost) => ({
  price: amount ?? grows?.from,
  from: amount === undefined && grows !== undefined && grows.by.length > 0 ? "from " : "",
});

/** "from 60 Industry", "30 Corpses", "Influence, by a rule". */
export function firstPriceInWords(cost: Cost): string {
  const { price, from } = firstPrice(cost);
  return price === undefined ? `${cost.currency.name}, by a rule` : `${from}${price.toLocaleString("en")}\u00a0${cost.currency.name}`;
}
