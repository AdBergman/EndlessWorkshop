import type { FactionAction, FactionTrait, MajorFactionLine } from "@/game/factionTypes";
import type { EffectLine, Text } from "@/game/types";

/** From the easiest to the hardest. No answer says the order; a word that is not here comes last. */
const difficulties = ["Beginner", "Advanced", "Expert"];

/** The factions of each difficulty, the easiest first. */
export function byDifficulty(factions: MajorFactionLine[]) {
  const place = (word: string) => (difficulties.includes(word) ? difficulties.indexOf(word) : difficulties.length);
  return [...new Set(factions.map(({ difficulty }) => difficulty))]
    .toSorted((a, b) => place(a) - place(b))
    .map((difficulty) => ({ difficulty, factions: factions.filter((faction) => faction.difficulty === difficulty) }));
}

/** Such a trait is a technology that is known from the first turn. It stands in "You start with". */
export const isTechnologyFromTheStart = ({ gives }: FactionTrait) => gives.some(({ kind }) => kind === "technology");

export const textInWords = (text: Text) => text.map((piece) => piece.text ?? "").join("").trim();
export const lineInWords = (line: EffectLine) => textInWords(line.text);

/** "1,000" for a number, and a rule of the game as it is. */
export const amountInWords = (amount: string | number) => (Number.isNaN(Number(amount)) ? `${amount}` : Number(amount).toLocaleString("en"));

export const turns = (amount: string | number) => `${amount} ${Number(amount) === 1 ? "turn" : "turns"}`;

/** "500 Influence", "Free", or for a price that rises "75 Influence, +50 for each Divine Population". */
export function priceInWords({ costs }: FactionAction): string {
  if (costs.every(({ amount }) => amount === "0")) return "Free";
  return costs
    .map(({ amount, currency, rises }) => {
      if (!rises || rises.times || rises.by.some(({ per }) => !per)) return `${amountInWords(amount)} ${currency.name}`;
      return [
        `${amountInWords(rises.base)} ${currency.name}`,
        ...rises.by.map((part) => `+${amountInWords(part.amount)} for each ${part.per}`),
        ...(rises.most ? [`at most ${amountInWords(rises.most)}`] : []),
      ].join(", ");
    })
    .join(" · ");
}

export const waitInWords = ({ cooldown }: FactionAction) => (cooldown ? `again after ${turns(cooldown)}` : undefined);

/** A number of something from the address. 1 for anything that is not one. */
export function readCount(text: string | null): number {
  const count = Number(text);
  return Number.isInteger(count) && count > 0 && count < 100 ? count : 1;
}
