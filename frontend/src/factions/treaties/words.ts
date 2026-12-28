import type {
  OpinionChange,
  TreatiesAnswer,
  Treaty,
  TreatyCondition,
  TreatyDiscount,
  TreatyPrice,
  TreatyPriceChange,
  Tribute,
} from "@/game/factionTypes";
import { oneOfTheFactions, theFactions } from "@/game/forWhom";
import type { Ref, Text } from "@/game/types";
import { allOf, anyOf, numberInWords, textInWords } from "@/game/words";

export const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

/** The page writes a real minus: "−50". */
const opinionInWords = (opinion: number) => `${opinion < 0 ? "−" : ""}${Math.abs(opinion)}`;

/** A sentence with the things in it as links, like those of the game. */
const sentence = (...parts: (string | Ref | false | undefined)[]): Text =>
  parts.flatMap((part) => (part ? [typeof part === "string" ? { text: part } : { text: part.name, link: part }] : []));

const withCapital = (text: Text): Text =>
  text.map((piece, index) => (index === 0 && piece.text && !piece.link ? { ...piece, text: capital(piece.text) } : piece));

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
  return withCapital(rest);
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
  const [first, ...others] = treaties.flatMap(({ toPropose, toRevoke }) => [toPropose, toRevoke ?? []].flat()).filter((price) => !isFree(price));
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
    const is = asked.map(({ factions }) => `is ${oneOfTheFactions(factions)}`);
    const isNot = shutOut.map(({ factions }) =>
      asked.some((one) => keys(one.factions) === keys(factions)) ? "is not" : `is not ${oneOfTheFactions(factions)}`,
    );
    return [{ words: `One of you ${[...is, ...isNot].join(", the other ")}`, shutsOut: false }];
  }
  const [iAm, theyAre] = [names(asked, "proposer"), names(asked, "other")];
  if (iAm.length > 0 && mine.length + theyAre.length === 0 && keys(iAm) === keys(theirs)) {
    return [{ words: `You are ${oneOfTheFactions(iAm)}, the other is not`, shutsOut: false }];
  }
  const line = (words: string, factions: typeof mine): Who[] =>
    factions.length > 0 ? [{ words: `${words} ${oneOfTheFactions(factions)}`, shutsOut: words.startsWith("Not") }] : [];
  return [
    ...(isForBoth ? line("Not with", mine) : [...line("Not for", mine), ...line("Not with", theirs)]),
    ...line("Only for", iAm),
    ...line("Only with", theyAre),
  ];
}

/** What else it asks for. */
export const otherConditions = ({ conditions }: Pick<Treaty, "conditions">) => conditions.filter((condition) => !isAboutFactions(condition));

/** All who begin with it or can get it. */
const whoHas = ({ factions, givenBy }: TreatyCondition) => [
  ...new Map([...factions, ...givenBy.flatMap((giver) => giver.factions)].map((faction) => [faction.key, faction])).values(),
];

/** "Synaptic Acceleration in Era 4 or the quest A Lost Slipper" */
const givers = ({ givenBy }: TreatyCondition) =>
  givenBy.flatMap(({ ref, era }, index) => [
    index > 0 && " or ",
    ref.kind === "quest" && "the quest ",
    ref,
    era !== undefined && ` in Era\u00a0${era}`,
  ]);

/** "The trait Stare of the Owl Court", "Your public opinion about the other empire is −50 or higher" */
export function conditionInWords(condition: TreatyCondition): Text {
  const { text, thing, side, mustNot, givenBy, belowOpinion, amountNotKnown } = condition;
  const who = whoHas(condition);
  if (thing && !mustNot) {
    if (who.length > 0) return sentence("the trait ", thing, ` of ${theFactions(who)}`, givenBy.length > 0 && ", from ", ...givers(condition));
    if (thing.kind === "technology" && side === "proposer") return sentence(thing, " researched by the one who proposes");
    if (thing.kind === "treaty" && side === "both") return sentence(thing, " signed");
  }
  if (amountNotKnown) return sentence(`${text}. By how much is not known`);
  if (belowOpinion !== undefined) {
    const end = opinionInWords(belowOpinion);
    if (side === "proposer" && mustNot) return sentence(`your public opinion about the other empire is ${end} or higher`);
    return sentence(`${text} (below ${end})`);
  }
  const [before, ...after] = thing ? text.split(thing.name) : [text];
  return sentence(before, after.length > 0 && thing, after.join(thing?.name));
}

/** What must hold, line by line, without what is about factions. What does instead of a single condition stands behind it. */
export function conditionLines({ conditions, instead }: Pick<Treaty, "conditions" | "instead">, left = conditions): Text[] {
  const others = instead.flatMap((condition, index) => [{ text: index > 0 ? ", or " : "" }, ...conditionInWords(condition)]);
  const isOne = conditions.length === 1 && others.length > 0;
  return [
    ...otherConditions({ conditions: left }).map((condition) => [
      ...withCapital(conditionInWords(condition)),
      ...(isOne ? sentence(", or ").concat(others) : []),
    ]),
    ...(conditions.length > 1 && others.length > 0 ? [sentence("Instead of all that: ").concat(others)] : []),
  ].map((text) => text.filter((piece) => piece.text));
}

/** Why a faction can never propose a treaty: "Never yours to declare: only for the Reed Folk". */
export function neverInWords({ signedByBoth }: Pick<Treaty, "signedByBoth">, condition: TreatyCondition): Text {
  const { thing, mustNot, factions, givenBy } = condition;
  const never = `Never yours to ${signedByBoth ? "sign" : "declare"}: `;
  if (mustNot) return thing ? sentence(never, "you have the trait ", thing) : sentence(`${never}its rule shuts out ${oneOfTheFactions(factions)}`);
  if (!thing) return sentence(`${never}only for ${theFactions(factions)}`);
  const getIt = theFactions([...new Map(givenBy.flatMap((giver) => giver.factions).map((faction) => [faction.key, faction])).values()]);
  return sentence(
    `${never}only with the trait `,
    thing,
    factions.length > 0 && `, which ${theFactions(factions)} begin with`,
    getIt.length > 0 && `${factions.length > 0 ? " and" : ", which"} ${getIt} get from `,
    ...(getIt.length > 0 ? givers(condition) : []),
  );
}

/** "3 of the 22 treaties are never yours to propose, and their rows say why. Others can still declare 2 of them to you; the other one is muted." */
export function closedInWords(all: number, never: number, reaching: number): string {
  const [are, their, theyAre] = never === 1 ? ["is", "its row says", "It is"] : ["are", "their rows say", "They are"];
  const whichReach = reaching < never ? `${reaching} of them` : never === 1 ? "it" : "all of them";
  const others = never - reaching;
  const muted = others === 1 ? "; the other one is muted" : others > 1 ? `; the other ${others} are muted` : "";
  const rest = reaching > 0 ? `Others can still declare ${whichReach} to you${muted}.` : `${theyAre} muted.`;
  return `${never} of the ${all} treaties ${are} never yours to propose, and ${their} why. ${rest}`;
}

/** For a treaty that asks for less than others: "Also in a truce". Nothing for one that needs a war. */
export function alsoIn({ notIn }: Pick<Treaty, "notIn">): string | undefined {
  if (notIn.includes("Peace")) return undefined;
  const open = (["War", "Truce"] as const).filter((relation) => !notIn.includes(relation));
  return open.length > 0 ? `Also in ${anyOf(open.map((relation) => `a ${relation.toLowerCase()}`))}` : undefined;
}

/** "30 turns". Nothing where something else begins at once. */
export function howLong({ turns, turnsNotKnown, truce }: Pick<Treaty, "turns" | "turnsNotKnown" | "truce">): string | undefined {
  if (turnsNotKnown) return "How long: Not known";
  if (turns) return `${turns} turns`;
  return truce ? undefined : "No set end";
}

const ordinals = new Intl.PluralRules("en", { type: "ordinal" });
const endings: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "st", two: "nd", few: "rd" };
const ordinal = (number: number) => `${number}${endings[ordinals.select(number)] ?? "th"}`;

/** "Public opinion of you: −20 for 10 turns with them", "When you revoke it: +5 for 10 turns with them" */
export function opinionsInWords(opinions: OpinionChange[]): string[] {
  const changeOf = ({ change, turns }: OpinionChange) => `${change < 0 ? "−" : "+"}${Math.abs(change)} for ${turns} turns`;
  const line = (start: string, some: OpinionChange[], end = "") => (some.length > 0 ? [`${start}: ${some.map(changeOf).join(", ")}${end}`] : []);
  const begun = opinions.filter(({ revoked }) => !revoked);
  const [first, ...later] = begun.filter(({ whose }) => whose === "both");
  const ofYou = begun
    .filter(({ whose }) => whose !== "both")
    .map((one) => `${changeOf(one)} with ${one.whose === "theirs" ? "them" : "all others"}`);
  return [
    ...(ofYou.length > 0 ? [`Public opinion of you: ${ofYou.join(", ")}`] : []),
    ...(first ? line("Public opinion of each other", [first], later.map((one) => `, ${changeOf(one)} from the ${ordinal(one.from)} recent one on`).join("")) : []),
    ...line("When you revoke it", opinions.filter(({ revoked }) => revoked), " with them"),
  ];
}

/** "Tribute: 100 Dust and 10 more for each point between the two war scores, times …" */
export const tributeInWords = ({ paidIn, base, perPoint, tidefallsPlus, most }: Tribute) =>
  `Tribute: ${numberInWords(base)} ${paidIn.name} and ${numberInWords(perPoint)} more for each point between the two war scores, ` +
  `times the number of Tidefalls so far plus ${tidefallsPlus}, at most ${numberInWords(most)}`;

const kindInWords: Partial<Record<Ref["kind"], string>> = { councilorEffect: "the councilor effect ", status: "the status ", trait: "the trait " };

/** "Discounts: 50% off all with the trait Sweet Talk for 10 turns". What is free without it needs none. */
export function discountsInWords(discounts: TreatyDiscount[], treaties: Treaty[]): Text {
  const costs = ({ key }: Ref) => treaties.some(({ ref, toPropose }) => ref.key === key && !isFree(toPropose));
  const useful = discounts.map((one) => ({ ...one, names: one.only.filter(costs).map(({ name }) => name) }));
  return useful
    .filter(({ only, names }) => only.length === 0 || names.length > 0)
    .flatMap(({ from, percent, turns, names }, index) =>
      sentence(
        index === 0 ? "Discounts: " : "; ",
        `${percent}% off ${names.length > 0 ? allOf(names) : "all"} with ${kindInWords[from.kind] ?? ""}`,
        from,
        turns !== undefined && ` for ${turns} turns`,
      ),
    );
}

export interface PriceLine {
  /** "To propose". Absent: the amount says it all. */
  label?: string;
  amount: string;
  notes: string[];
}

/** What it costs to propose and to revoke a treaty, without what is said for all of them. */
export function pricesInWords(treaty: Treaty, answer: Pick<TreatiesAnswer, "lowestOpinion" | "highestOpinion">, sharedChanges: string[] = []) {
  const line = (label: string, price: TreatyPrice): PriceLine => {
    const ends = endsOfPrice(price, lowestOpinionFor(treaty, answer), answer.highestOpinion);
    const own = price.changes.filter(({ text }) => !sharedChanges.includes(text));
    return { label, amount: `${numberInWords(price.base)} ${price.paidIn.name}`, notes: [...(ends ? [ends] : []), ...own.map(changeInWords)] };
  };
  const { toPropose, toRevoke } = treaty;
  return {
    toPropose: isFree(toPropose) ? { amount: "Free", notes: [] } : line("To propose", toPropose),
    toRevoke: !toRevoke
      ? { amount: "Cannot be revoked", notes: [] }
      : isFree(toRevoke)
        ? { amount: "Free to revoke", notes: [] }
        : line("To revoke", toRevoke),
  } satisfies Record<string, PriceLine>;
}

/** "Ends your Close Borders with them" */
export const endsInWords = (other: Ref) => sentence("Ends your ", other, " with them");

/** All that the row of a treaty says, for the search. */
export function linesOf(treaty: Treaty, answer: TreatiesAnswer): string[] {
  const { text, ends, notCertain, opinions, tribute, signedByBoth } = treaty;
  const { toPropose, toRevoke } = pricesInWords(treaty, answer);
  return [
    ...(text ? [textInWords(text)] : []),
    ...notCertain,
    ...ends.map((other) => textInWords(endsInWords(other))),
    ...whoInWords(treaty).map(({ words }) => words),
    ...conditionLines(treaty).map(textInWords),
    ...opinionsInWords(opinions),
    ...(tribute ? [tributeInWords(tribute)] : []),
    ...[toPropose, toRevoke].flatMap(({ label, amount, notes }: PriceLine) => [`${label ?? ""} ${amount}`, ...notes]),
    ...(toPropose.amount === "Free" ? ["Free to propose"] : []),
    ...[howLong(treaty), alsoIn(treaty), signedByBoth ? "Both sides sign" : "You decide alone"].flatMap((words) => words ?? []),
  ];
}
