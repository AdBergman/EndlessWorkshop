import type { ClergyView, FactionAction, Stance } from "@/game/factionTypes";
import type { EffectLine, Ref, Text } from "@/game/types";
import { numberInWords, lineInWords, textInWords } from "./words";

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

/** "-50% on … cost" says once more what the price of the action already says. */
const isPriceLine = (line: EffectLine, { actions }: Form) =>
  actions.some(({ action, priceTimes }) => {
    const [, percent] = /^([+-]\d+)% /.exec(lineInWords(line)) ?? [];
    return priceTimes !== undefined && Number(percent) === Math.round((priceTimes - 1) * 100) && lineInWords(line).includes(action.name);
  });

const linesOf = (form: Form) => form.effects.filter((line) => !isPriceLine(line, form));

/** What an action gives in this stance. */
export const gainsOf = (form: Form, action: Ref) => linesOf(form).filter((line) => lineInWords(line).includes(action.name));

export interface Difference {
  of: Text;
  words: string;
  /** For each form. Undefined: it does not have this line. */
  amounts: (string | undefined)[];
}

/** All lines of some forms, each once, with what they are in each form. */
export function compared(forms: Form[]): Difference[] {
  const lines = forms.map((form) => linesOf(form).map(amountOf));
  const words = [...new Set(lines.flat().map((line) => line.words))];
  return words.map((one) => {
    const found = lines.map((ofForm) => ofForm.find((line) => line.words === one));
    return { of: found.find((line) => !!line)?.of ?? [], words: one, amounts: found.map((line) => line && (line.amount ?? "Yes")) };
  });
}

export const isTheSame = ({ amounts }: Difference) => amounts.every((amount) => amount === amounts[0]);

/** The actions that a later form of a stance changes. Often that is only what follows, and neither the price nor what the clergy says. */
export function changedActions(first: Form, later: Form): { view: ClergyView; isOnlyWhatFollows: boolean }[] {
  return later.actions.flatMap((view) => {
    const before = first.actions.find(({ action }) => action.key === view.action.key);
    if (JSON.stringify(before) === JSON.stringify(view)) return [];
    return [{ view, isOnlyWhatFollows: !!before && before.clergy === view.clergy && before.priceTimes === view.priceTimes }];
  });
}

/** What the prices of all these actions grow with: "Holy Oculum level". Undefined where they do not agree. */
export function growsWith(actions: FactionAction[]): string | undefined {
  const parts = actions.flatMap(({ costs }) => costs.flatMap(({ rises }) => (rises ? [...rises.by.map(({ per }) => per), rises.times] : [])));
  const names = new Set(parts.filter((name) => !!name));
  return names.size === 1 ? [...names][0] : undefined;
}

/** The price for so many of what it grows with, after what the stance does to it. */
export function priceFor({ costs }: FactionAction, count: number, times = 1): string {
  return costs
    .map(({ amount, currency, rises }) => {
      const full = rises && !rises.times ? rises.by.reduce((sum, part) => sum + part.amount * count, rises.base) : Number(amount);
      const price = Number.isNaN(full) ? `${amount}${times === 1 ? "" : `, × ${times}`}` : numberInWords(full * times);
      return `${price} ${currency.name}`;
    })
    .join(" · ");
}
