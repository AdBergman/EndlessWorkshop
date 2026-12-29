import type { ActionNumber, FactionTrait, ForOthers, Gauge, MajorFactionAnswer, MajorFactionLine, TechnologyRow } from "@/game/factionTypes";
import type { EffectLine, Ref, Source, Text } from "@/game/types";
import { textInWords, turns } from "@/game/words";

/** From the easiest to the hardest. No answer says the order; a word that is not here comes last. */
const difficulties = ["Beginner", "Advanced", "Expert"];

export const howHard = ({ difficulty }: Pick<MajorFactionLine, "difficulty">) =>
  difficulties.includes(difficulty) ? difficulties.indexOf(difficulty) : difficulties.length;

/** A text of the game after so many sentences, or after its first paragraph where that has no more: what comes before, and the rest. */
function cutAfter(most: number, text: Text): [beginning: Text, rest: Text] {
  let sentences = 0;
  for (const [index, piece] of text.entries()) {
    const words = piece.text ?? "";
    const end = [...words.matchAll(/\n|[.!?](?=\s|$)/g)].find(([sign]) => sign === "\n" || ++sentences === most);
    if (!end) continue;
    const cut = end.index + 1;
    const rest = [{ ...piece, text: words.slice(cut).trimStart() }, ...text.slice(index + 1)];
    return [[...text.slice(0, index), { ...piece, text: words.slice(0, cut).trimEnd() }], textInWords(rest) ? rest : []];
  }
  return [text, []];
}

/** Two sentences of a text of the game, or fewer where its first paragraph has no more. A row of a table has no room for the rest. */
export const beginningOf = (text: Text): Text => cutAfter(2, text)[0];

/** What a faction is in one sentence of the game, or in two where the first is so short that it only begins to say it, and then the rest. */
export function inShort(summary: Text): [beginning: Text, rest: Text] {
  const first = cutAfter(1, summary);
  return textInWords(first[0]).split(/\s+/).length < 12 ? cutAfter(2, summary) : first;
}

/** The same words and icons, where the whole of it is one link already. */
export const withoutLinks = (text: Text): Text => text.map(({ link, ...piece }) => ({ ...piece, text: piece.text ?? link?.name }));

/** "Workshop, Stonework, Keep, Forum and 12 more". */
export function someOf(names: string[], most = 5): string {
  // Nobody is told that there is one more, in place of its name.
  const shown = names.length <= most + 1 ? names : names.slice(0, most);
  const rest = names.length - shown.length;
  return shown.join(", ") + (rest > 0 ? ` and ${rest} more` : "");
}

/** The lines of a text, which can begin anywhere in one of its pieces. */
const linesOf = (text: Text): Text[] =>
  text
    .flatMap((piece) => (piece.text ?? "").split("\n").map((words, index) => ({ isNew: index > 0, piece: { ...piece, text: words } })))
    .reduce<Text[]>((lines, { isNew, piece }) => (isNew ? [...lines, [piece]] : [...lines.slice(0, -1), [...(lines.at(-1) ?? []), piece]]), []);

/**
 * What the text of a gauge has to add. Where the playstyle has a card of the same name, that has said what the gauge is, so the first line goes.
 * So does every other line that names only what the card names, or each of the actions: what some of them say is not said for all.
 */
export function notSaidYet({ name, text }: Gauge, { howItPlays, actions }: Pick<MajorFactionAnswer, "howItPlays" | "actions">): Text | undefined {
  const card = howItPlays.find(({ title }) => title === name);
  if (!card || !text) return text;
  const names = (said: Text, key: string) => said.some(({ link }) => link?.key === key);
  const isSaid = (key: string) => names(card.text, key) || (actions.length > 0 && actions.every(({ text }) => names(text, key)));
  const left = linesOf(text)
    .slice(1)
    .filter((line) => line.some(({ link }) => link && !isSaid(link.key)));
  return left.length > 0 ? left.flatMap((line, index) => (index > 0 ? [{ text: "\n" }, ...line] : line)) : undefined;
}

/** The army of the first turn can have the same unit twice. */
export const oncePerName = (things: Ref[]) =>
  things
    .filter(({ key }, index) => things.findIndex((other) => other.key === key) === index)
    .map((thing) => ({ thing, amount: things.filter(({ key }) => key === thing.key).length }));

/** Such a trait is a technology that is known from the first turn. It stands in the start. */
export const isTechnologyFromTheStart = ({ gives }: FactionTrait) => gives.some(({ kind }) => kind === "technology");

export const lineInWords = (line: EffectLine) => textInWords(line.text);

export const isAmong = (factions: { key: string }[], { key }: { key: string }) => factions.some((one) => one.key === key);

/** What most of them are. Of two that are as many, the first. */
export function usualOf<Value extends string | number | null>(values: Value[]): Value | undefined {
  const howMany = (value: Value) => values.filter((other) => other === value).length;
  return values.toSorted((a, b) => howMany(b) - howMany(a)).at(0);
}

/** "Other factions: own version, Era 5", and "Most other factions" where some have nothing of that name. */
export function othersInWords({ factions, era, same }: ForOthers, others: number): string {
  const isMost = factions * 2 > others;
  const who = factions === others ? "Other factions" : isMost ? "Most other factions" : factions === 1 ? "One other faction" : `${factions} other factions`;
  return `${who}: ${same ? "the same" : "own version"}${era ? `, Era\u00a0${era}` : ""}`;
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
