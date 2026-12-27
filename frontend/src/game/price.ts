import type { Cost } from "./types";

/** How much, in words: "1,152", or the rule in brackets when the price depends on what the player has built. */
export const amountInWords = ({ amount, rule }: Cost) => amount?.toLocaleString("en") ?? `(${rule})`;

/** "400 Dust · 20 Titanium". A line may break between two prices, but not inside one. */
export const priceInWords = (costs: Cost[]) =>
  costs.map((cost) => `${amountInWords(cost)}\u00a0${cost.currency.name}`).join("\u00a0· ");
