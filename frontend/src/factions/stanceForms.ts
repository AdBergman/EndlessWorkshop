import type { ClergyView, FactionAction, Stance } from "@/game/factionTypes";
import type { EffectLine, Text } from "@/game/types";
import { allOf, numberInWords, textInWords } from "@/game/words";

export type Form = Stance["forms"][number];

/** A line of a stance: "+5", and what it is five of. */
export interface Amount {
  /** Absent: the line has no number in front. */
  amount?: string;
  of: Text;
  /** The same as plain words, to find it in another stance. */
  words: string;
}

function amountOf({ text }: EffectLine): Amount {
  const [first, ...others] = text;
  const [, amount, rest = ""] = /^([+-]\s?[\d.,]+%?)\s*(.*)$/s.exec(first?.text ?? "") ?? [];
  const of = !amount ? text : rest ? [{ ...first, text: rest }, ...others] : others;
  return { amount: amount?.replace("-", "−"), of, words: textInWords(of) };
}

export interface Difference {
  of: Text;
  words: string;
  /** For each list. Undefined: it does not have this line. */
  amounts: (string | undefined)[];
}

/** The lines of some lists, each once, with what they are in each list. */
export function compared(lists: EffectLine[][]): Difference[] {
  const lines = lists.map((effects) => effects.map(amountOf));
  const words = [...new Set(lines.flat().map((line) => line.words))];
  return words.map((one) => {
    const found = lines.map((list) => list.find((line) => line.words === one));
    return { of: found.find((line) => !!line)?.of ?? [], words: one, amounts: found.map((line) => line && (line.amount ?? "Yes")) };
  });
}

export const isTheSame = ({ amounts }: Difference) => amounts.every((amount) => amount === amounts[0]);

/** The actions that are not as they were in the first form of a stance. */
export const changedActions = (first: Form, later: Form): { before?: ClergyView; view: ClergyView }[] =>
  later.actions
    .map((view) => ({ view, before: first.actions.find(({ action }) => action.key === view.action.key) }))
    .filter(({ view, before }) => JSON.stringify(view) !== JSON.stringify(before));

/** What the prices of all these actions grow with: "Holy Oculum level". Undefined where they do not agree. */
export function growsWith(actions: FactionAction[]): string | undefined {
  const parts = actions.flatMap(({ costs }) => costs.flatMap(({ rises }) => (rises ? [...rises.by.map(({ per }) => per), rises.times] : [])));
  const names = new Set(parts.filter((name) => !!name));
  return names.size === 1 ? [...names][0] : undefined;
}

/** The price for so many of what it grows with, after what the stance does to it. */
export function priceFor({ costs }: FactionAction, count: number, times = 1): string {
  const prices = costs.map(({ amount, currency, rises }) => {
    const full = rises && !rises.times ? rises.by.reduce((sum, part) => sum + part.amount * count, rises.base) : Number(amount);
    const price = Number.isNaN(full) ? `${amount}${times === 1 ? "" : `, × ${times}`}` : numberInWords(full * times);
    return `${price} ${currency.name}`;
  });
  return allOf(prices);
}
