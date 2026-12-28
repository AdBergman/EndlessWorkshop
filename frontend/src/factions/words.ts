import type { ActionNumber, FactionAction, FactionTrait, ForOthers, MajorFactionLine, Population, TechnologyRow } from "@/game/factionTypes";
import type { EffectLine, Ref, Source, Text } from "@/game/types";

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
export const numberInWords = (amount: string | number) => (Number.isNaN(Number(amount)) ? `${amount}` : Number(amount).toLocaleString("en"));

const and = new Intl.ListFormat("en-GB");
export const allOf = (words: string[]) => and.format(words);
const or = new Intl.ListFormat("en-GB", { type: "disjunction" });
export const anyOf = (words: string[]) => or.format(words);

/** "the Necrophage and the Severed Claws". */
export const theFactions = (factions: Ref[], joined = allOf) => joined(factions.map(({ name }) => `the ${name}`));

export const isAmong = (factions: { key: string }[], { key }: { key: string }) => factions.some((one) => one.key === key);

/** What most of them are. Of two that are as many, the first. */
export function usualOf<Value extends string | number | null>(values: Value[]): Value | undefined {
  const howMany = (value: Value) => values.filter((other) => other === value).length;
  return values.toSorted((a, b) => howMany(b) - howMany(a)).at(0);
}

export const bonusesStay = "A bonus you have reached stays, even if you fall below the number later.";

/** "“on Artisans” and “on Scribes”: only while it works as one." */
export function workInWords(peoples: Population[]): string | undefined {
  const work = [...new Set(peoples.flatMap((people) => people.work))].map((name) => `“on\u00a0${name}”`);
  return work.length > 0 ? `${allOf(work)}: only while it works as one.` : undefined;
}

/** "4 Food each turn". Null: not known. */
export const mealOf = ({ eats }: Population) => eats && `${eats.amount} ${eats.of.name} each turn`;
export const eatsInWords = (people: Population) => (people.eats ? `Eats ${mealOf(people)}` : "What it eats is not known");

/** The price of a technology rises with every one that is known. */
export const fromScience = (price: number) => `from ${price.toLocaleString("en")} Science`;

/** "Most others have another form of it, in Era 2". */
export function othersInWords({ factions, era, same }: ForOthers, others: number): string {
  const who = factions * 2 > others ? "Most others have" : factions === 1 ? "One other faction has" : `${factions} other factions have`;
  return `${who} ${same ? "the same" : "another form of it"}${era ? `, in Era\u00a0${era}` : ""}`;
}

const isBroughtBy = ({ from, answer }: Source, quest: Ref) => answer !== undefined && from?.key === quest.key;

/**
 * "only one of the three": each answer of one quest gives another technology, and nothing else brings them.
 *
 * @param all those of the same list
 */
export function oneOfInWords({ sources: [source] }: TechnologyRow, all: TechnologyRow[]): string | undefined {
  const quest = source?.answer && source.from;
  if (!quest) return undefined;
  const byAnswer = all.filter(({ era, sources }) => era === undefined && sources.length > 0 && sources.every((one) => isBroughtBy(one, quest)));
  const answers = byAnswer.flatMap(({ sources }) => sources.map(({ answer }) => answer));
  if (byAnswer.length < 2 || new Set(answers).size < answers.length) return undefined;
  return `only one of the ${["two", "three", "four"][byAnswer.length - 2] ?? byAnswer.length}`;
}

export const turns = (amount: string | number) => `${amount} ${Number(amount) === 1 ? "turn" : "turns"}`;

/** "500 Influence", "Free", or for a price that rises "75 Influence, +50 for each Divine Population". */
export function actionPrice({ costs }: FactionAction): string {
  if (costs.every(({ amount }) => amount === "0")) return "Free";
  return costs
    .map(({ amount, currency, rises }) => {
      if (!rises || rises.times || rises.by.some(({ per }) => !per)) return `${numberInWords(amount)} ${currency.name}`;
      return [
        `${numberInWords(rises.base)} ${currency.name}`,
        ...rises.by.map((part) => `+${numberInWords(part.amount)} for each ${part.per}`),
        ...(rises.most ? [`at most ${numberInWords(rises.most)}`] : []),
      ].join(", ");
    })
    .join(" · ");
}

export const actionWait = ({ cooldown }: FactionAction) => (cooldown ? `again after ${turns(cooldown)}` : undefined);

/**
 * "150 Damage", "Range 1, +1 for each level of the Wish", or "Eternal Sunshine Duration: 10 turns".
 *
 * @param counted what a reader has chosen so many of. It is worked out, and any other part stands as a rule
 */
export function actionNumber({ unit, name, amount: { base, by } }: ActionNumber, counted?: string, count = 1): string {
  const isChosen = ({ per }: { per?: string }) => per !== undefined && per === counted;
  const amount = by.filter(isChosen).reduce((sum, part) => sum + part.amount * count, base);
  const words = { damage: `${amount} Damage`, range: `Range ${amount}`, turns: turns(amount), percent: `${amount}%` }[unit];
  const rules = by.filter((part) => !isChosen(part)).map((part) => `, ${part.amount < 0 ? "−" : "+"}${Math.abs(part.amount)} for each ${part.per}`);
  return [name && `${name}: `, words, ...rules].join("");
}

/** A number of something from the address, never more than there can be. 1 for anything that is not one. */
export function readCount(text: string | null, most = 99): number {
  const count = Number(text);
  return Number.isInteger(count) && count > 0 ? Math.min(count, most) : 1;
}
