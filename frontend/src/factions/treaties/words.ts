import type { TreatiesAnswer, Treaty, TreatyCondition, TreatyPrice, TreatyPriceChange } from "@/game/factionTypes";
import type { Text } from "@/game/types";
import { anyOf, numberInWords, textInWords, theFactions } from "../words";

export const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

/** The page writes a real minus: "−50". */
const opinionInWords = (opinion: number) => `${opinion < 0 ? "−" : ""}${Math.abs(opinion)}`;

/** The first words of all these texts, "Signing this Treaty will ". One text alone shares nothing. */
export function sharedStart(texts: Text[]): string {
  const [first, ...others] = texts.map((text) => text.map((piece) => piece.text ?? "").join(""));
  if (others.length === 0) return "";
  let end = 0;
  while (end < first.length && others.every((other) => other[end] === first[end])) end++;
  // Only whole words.
  return first.slice(0, first.lastIndexOf(" ", end - 1) + 1);
}

/** The text without its first words, and with a capital again. */
export function withoutStart(text: Text, start: string): Text {
  if (!start) return text;
  let left = start.length;
  const rest = text.flatMap((piece) => {
    const cut = Math.min(left, piece.text?.length ?? 0);
    left -= cut;
    return cut > 0 && cut === piece.text?.length ? [] : [{ ...piece, text: piece.text?.slice(cut) }];
  });
  return rest.map((piece, index) => (index === 0 && piece.text ? { ...piece, text: capital(piece.text) } : piece));
}

const isFree = ({ highest }: TreatyPrice) => highest === 0;

/** "150 at opinion 100, free at −100", the higher first. Nothing for a price that no opinion changes. */
export function endsOfPrice(price: TreatyPrice, lowestOpinion: number, highestOpinion: number): string | undefined {
  if (price.perOpinion === 0) return undefined;
  const at = (opinion: number) => ({ opinion, amount: Math.min(price.highest, Math.max(price.lowest, price.base + price.perOpinion * opinion)) });
  return [at(highestOpinion), at(lowestOpinion)]
    .sort((a, b) => b.amount - a.amount)
    .map(({ opinion, amount }, index) => `${amount === 0 ? "free" : numberInWords(amount)} at ${index === 0 ? "opinion " : ""}${opinionInWords(opinion)}`)
    .join(", ");
}

/** The lowest opinion with which one can have it. Some declarations are only for those who do not think too badly of the other one. */
export const lowestOpinionFor = ({ conditions }: Treaty, { lowestOpinion }: Pick<TreatiesAnswer, "lowestOpinion">) =>
  conditions.find(({ mustNot, side, belowOpinion }) => mustNot && side === "proposer" && belowOpinion !== undefined)?.belowOpinion ?? lowestOpinion;

/** What every price has that is not nothing, so that no row has to say it: the changes, and the most that can ever be paid. */
export function sharedByPrices(treaties: Treaty[]): { changes: string[]; most?: number; paidIn?: string } {
  const [first, ...others] = treaties.flatMap(({ toPropose, toCancel }) => [toPropose, toCancel ?? []].flat()).filter((price) => !isFree(price));
  if (!first) return { changes: [] };
  const isShared = ({ text }: TreatyPriceChange) => others.every(({ changes }) => changes.some((change) => change.text === text));
  return {
    changes: first.changes.filter(isShared).map(({ text }) => text),
    most: others.every(({ most }) => most === first.most) ? first.most : undefined,
    paidIn: first.paidIn.name,
  };
}

/** "From the second Tidefall on, every price is multiplied by the number of Tidefalls so far.", from the words for one price. */
export const forEveryPrice = (change: string) =>
  change.includes("that times") ? `${capital(change.replace("that times", "every price is multiplied by"))}.` : `For every price: ${change}.`;

/** "half as much if you have the trait Stare (the Owl Court)" */
export const changeInWords = ({ text, factions }: TreatyPriceChange) => (factions.length > 0 ? `${text} (${theFactions(factions)})` : text);

/** Whether a condition is about who the two empires are. */
const isAboutFactions = ({ factions, mustNot, thing }: TreatyCondition) => factions.length > 0 && (mustNot || !thing);

export interface Who {
  words: string;
  /** It names those who cannot. */
  shutsOut: boolean;
}

/** Who can have it, and with whom: "Not with the Owl Court", "Only for the Reed Folk". */
export function whoInWords({ conditions, eitherWay }: Pick<Treaty, "conditions" | "eitherWay">): Who[] {
  const about = conditions.filter(isAboutFactions);
  const [shutOut, asked] = [true, false].map((mustNot) => about.filter((condition) => condition.mustNot === mustNot));
  const names = (some: TreatyCondition[], side?: TreatyCondition["side"]) =>
    [...new Map(some.filter((one) => !side || one.side === side).flatMap(({ factions }) => factions.map((faction) => [faction.key, faction]))).values()];
  const [mine, theirs] = [names(shutOut, "proposer"), names(shutOut, "other")];
  const keys = (some: { key: string }[]) => some.map(({ key }) => key).sort().join();
  const isForBoth = mine.length > 0 && keys(mine) === keys(theirs);

  if (eitherWay && !isForBoth && about.length > 0) {
    const is = asked.map(({ factions }) => `is ${theFactions(factions, anyOf)}`);
    const isNot = shutOut.map(({ factions }) =>
      asked.some((one) => keys(one.factions) === keys(factions)) ? "is not" : `is not ${theFactions(factions, anyOf)}`,
    );
    return [{ words: `One of you ${[...is, ...isNot].join(", the other ")}`, shutsOut: false }];
  }
  const [iAm, theyAre] = [names(asked, "proposer"), names(asked, "other")];
  if (iAm.length > 0 && mine.length + theyAre.length === 0 && keys(iAm) === keys(theirs)) {
    return [{ words: `You are ${theFactions(iAm, anyOf)}, the other is not`, shutsOut: false }];
  }
  const line = (words: string, factions: typeof mine): Who[] =>
    factions.length > 0 ? [{ words: `${words} ${theFactions(factions, anyOf)}`, shutsOut: words.startsWith("Not") }] : [];
  return [
    ...(isForBoth ? line("Not with", mine) : [...line("Not for", mine), ...line("Not with", theirs)]),
    ...line("Only for", iAm),
    ...line("Only with", theyAre),
  ];
}

/** What else it asks for. */
export const otherConditions = ({ conditions }: Pick<Treaty, "conditions">) => conditions.filter((condition) => !isAboutFactions(condition));

/** "Your public opinion about the other empire is Very Low (below −50)" */
export function conditionInWords({ text, belowOpinion, amountNotKnown }: TreatyCondition): string {
  if (amountNotKnown) return `${text}. How much is not known`;
  return belowOpinion === undefined ? text : `${text} (below ${opinionInWords(belowOpinion)})`;
}

/** For a treaty that asks for less than others: "Also in a truce". Nothing for one that needs a war. */
export function alsoIn({ notIn }: Pick<Treaty, "notIn">): string | undefined {
  if (notIn.includes("Peace")) return undefined;
  const open = (["War", "Truce"] as const).filter((relation) => !notIn.includes(relation));
  return open.length > 0 ? `Also in ${anyOf(open.map((relation) => `a ${relation.toLowerCase()}`))}` : undefined;
}

/** "30 turns". Nothing where something else begins at once. */
export function howLong({ turns, truce }: Pick<Treaty, "turns" | "truce">): string | undefined {
  if (turns) return `${turns} turns`;
  return truce ? undefined : "No set end";
}

/** All that the row of a treaty says, for the search. */
export function linesOf(treaty: Treaty): string[] {
  const { text, conditions, instead, ends, notCertain, toPropose, toCancel } = treaty;
  return [
    ...(text ? [textInWords(text)] : []),
    ...notCertain,
    ...ends.map(({ name }) => `Proposing it ends your ${name}`),
    ...whoInWords(treaty).map(({ words }) => words),
    ...[...conditions, ...instead].map(conditionInWords),
    ...[toPropose, toCancel].flatMap((price) => price?.changes.map(changeInWords) ?? []),
    ...[alsoIn(treaty) ?? []].flat(),
  ];
}
