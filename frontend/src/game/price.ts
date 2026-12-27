import type { Cost } from "./types";

/** How much, in words: "1,152", or the rule in brackets when the price depends on what the player has built. */
export const amountInWords = ({ amount, rule }: Cost) => amount?.toLocaleString("en") ?? `(${rule})`;

/** "400 Dust · 20 Titanium" */
export const priceInWords = (costs: Cost[]) =>
  costs.map((cost) => `${amountInWords(cost)} ${cost.currency.name}`).join(" · ");
