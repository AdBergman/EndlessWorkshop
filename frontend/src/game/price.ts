import type { Cost, Ref } from "./types";

/** For an answer that gives only the number, because everybody knows what it is paid in. */
export const science: Ref = { kind: "term", key: "GameScience", name: "Science" };
export const dust: Ref = { kind: "term", key: "GameDust", name: "Dust" };

/** How much, in words: "1,152", or the rule in brackets when the price depends on what the player has built. */
export const amountInWords = ({ amount, rule }: Cost) => amount?.toLocaleString("en") ?? `(${rule})`;

/** What the first one costs. A price of its own is just that; one worked out from what stands in the City is the lowest. */
export const firstPrice = ({ amount, grows }: Pick<Cost, "amount" | "grows">) => ({
  price: amount ?? grows?.from,
  from: amount === undefined && grows !== undefined && grows.by.length > 0 ? "from " : "",
});

/** "from 60 Industry", "30 Corpses", "Influence, by a rule". */
export function firstPriceInWords(cost: Pick<Cost, "amount" | "grows" | "currency">): string {
  const { price, from } = firstPrice(cost);
  return price === undefined ? `${cost.currency.name}, by a rule` : `${from}${price.toLocaleString("en")}\u00a0${cost.currency.name}`;
}
