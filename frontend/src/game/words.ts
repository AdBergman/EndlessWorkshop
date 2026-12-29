import type { FactionAction } from "./factionTypes";
import type { Text } from "./types";

export const textInWords = (text: Text) => text.map((piece) => piece.text ?? "").join("").trim();

/** The game writes a loss with a hyphen, which many screen readers leave out. */
export const withMinus = (text: string) => text.replace(/(^|\s)-(?=\d)/g, "$1−");

/** "1,000" for a number, and a rule of the game as it is. */
export const numberInWords = (amount: string | number) => (Number.isNaN(Number(amount)) ? `${amount}` : Number(amount).toLocaleString("en"));

/** "+10", "−5". */
export const signed = (amount: number) => `${amount < 0 ? "−" : "+"}${Math.abs(amount)}`;

const and = new Intl.ListFormat("en-GB");
export const allOf = (words: string[]) => and.format(words);
const or = new Intl.ListFormat("en-GB", { type: "disjunction" });
/** "Trust or Sanction". */
export const anyOf = (words: string[]) => or.format(words);

export const article = (name: string) => (/^[aeiou]/i.test(name) ? "an" : "a");
/** "a Legionary", "an Archer". */
export const withA = (name: string) => `${article(name)} ${name}`;

export const turns = (amount: string | number) => `${amount} ${Number(amount) === 1 ? "turn" : "turns"}`;

/** "500 Influence", "Free", or for a price that rises "75 Influence, +50 for each Divine Population". */
export function actionPrice({ costs }: FactionAction): string {
  if (costs.every(({ amount }) => amount === "0")) return "Free";
  const prices = costs.map(({ amount, currency, rises }) => {
    if (!rises || rises.times || rises.by.some(({ per }) => !per)) return `${numberInWords(amount)} ${currency.name}`;
    return [
      `${numberInWords(rises.base)} ${currency.name}`,
      ...rises.by.map((part) => `+${numberInWords(part.amount)} for each ${part.per}`),
      ...(rises.most ? [`at most ${numberInWords(rises.most)}`] : []),
    ].join(", ");
  });
  return allOf(prices);
}

export const actionWait = ({ cooldown }: FactionAction) => (cooldown ? `again after ${turns(cooldown)}` : undefined);
