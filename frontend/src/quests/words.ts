import { exceptionsOf, theFactions } from "@/game/forWhom";
import type { Outcome, QuestAmount, QuestAnswer, QuestGroup, QuestPlace, QuestRow, QuestStop, QuestStoryAnswer, QuestTask, QuestWait, TalkPage } from "@/game/questTypes";
import type { Piece, Ref, Text } from "@/game/types";
import { allOf, anyOf, turns } from "@/game/words";

/** The road that a step stands on: "after Trust". Empty as long as there is only one. */
export const roadInWords = ({ after, afterFailure }: QuestPlace) =>
  [...(afterFailure ? ["after a failure"] : []), ...(after.length > 0 ? [`after ${anyOf(after)}`] : [])].join(", ");

/** "Chapter 3, step 2, after Trust". Several steps of a story have the same name, so that alone would not do. */
export const placeInWords = (place: QuestPlace) =>
  [`Chapter ${place.chapter}`, `step ${place.step}`, roadInWords(place)].filter(Boolean).join(", ");

/** An earlier step: "step 1", "chapter 5, step 2". A few chapters begin again on each road, and then both have the same number. */
export function stepSeenFrom({ chapter, step }: QuestPlace, here: QuestPlace): string {
  if (chapter !== here.chapter) return `chapter ${chapter}, step ${step}`;
  return step === here.step ? "the step before" : `step ${step}`;
}

/** Before what a step brings with every one of its answers. */
export const eitherChoice = ({ length }: unknown[]) => (length === 2 ? "Either choice" : "Any choice");

/** Where something leads, seen from the place `here`. A step with the same numbers as this one has another name. */
export function stopInWords({ quest, place }: QuestStop, here?: QuestPlace): string {
  const isAlike = place?.chapter === here?.chapter && place?.step === here?.step && place?.afterFailure === here?.afterFailure;
  return place && !isAlike ? placeInWords(place) : quest.name;
}

/** "chapter 5, step 1", for the middle of a sentence. */
export const inSentence = (words: string) => words.replace(/^Chapter /, "chapter ");

/** A task that does not lead on: "Then back to chapter 6, step 1". Undefined for all others. */
export function backInWords({ leadsTo }: QuestTask, { quest, place }: QuestStop & { place: QuestPlace }): string | undefined {
  if (leadsTo?.quest.key === quest.key) return "Then this step comes again";
  const to = leadsTo?.place;
  return to?.chapter === place.chapter && to.step < place.step ? `Then back to ${inSentence(placeInWords(to))}` : undefined;
}

/** "begins on turn 3 at Fast speed, 5 at Normal, 7 at Endless". */
export const startInWords = (starts: QuestStoryAnswer["starts"]) =>
  `begins on turn ${starts.map(({ speed, turn }, index) => `${turn} at ${speed}${index === 0 ? " speed" : ""}`).join(", ")}`;

/** "Comes from turn 10, and 10 turns after chapter 2 began at the earliest, after the first Tidefall". */
export function waitInWords({ fromTurn, afterChapter: last, when }: QuestWait): string {
  const times = [fromTurn && `from turn ${fromTurn}`, last && `${turns(last.turns)} after chapter ${last.chapter} began at the earliest`];
  return `Comes ${[times.filter(Boolean).join(", and "), when].filter(Boolean).join(", ")}`;
}

export const plain = (number: number) => `${number < 0 ? "−" : ""}${Math.abs(number).toLocaleString("en")}`;
/** With a sign, for what is given or taken. */
export const signed = (number: number) => `${number < 0 ? "" : "+"}${plain(number)}`;

/** How much it is in this Era. Undefined where the Era changes nothing, or is not known. */
export function valueInEra({ by }: QuestAmount, era: number | undefined): number | undefined {
  if (by?.count !== "era" || !era) return undefined;
  return by.values[by.lastHolds ? Math.min(era - by.from, by.values.length - 1) : era - by.from];
}

/** "+150" for this Era. Without an Era all that it can be: "+75 to 950". */
export function amountInWords(amount: QuestAmount, era: number | undefined, write = signed): string {
  const { value = valueInEra(amount, era), percent, by, rule } = amount;
  if (value !== undefined) return `${write(value)}${percent ? "%" : ""}`;
  return by ? `${write(by.values[0])} to ${plain(by.values[by.values.length - 1])}` : `(${rule})`;
}

/** What decides how much it is: "in Era 2", or "by Era" as long as nobody has chosen one. Undefined where it is always the same. */
export function decidedBy(amount: QuestAmount, era: number | undefined): string | undefined {
  if (valueInEra(amount, era) !== undefined) return `in Era\u00a0${era}`;
  return amount.by && { era: "by\u00a0Era", tidefalls: "by\u00a0Tidefall" }[amount.by.count];
}

/** The same without a sign, for a price or a level. */
export const numberOf = (amount: QuestAmount, era: number | undefined) => amountInWords(amount, era, plain);

/** The words of a text without what they lead to, for a place that is a link itself. */
export const withoutLinks = (text: Text): Text => text.map(({ link, ...piece }): Piece => ({ ...piece, text: piece.text ?? link?.name }));

/** What everybody knows, "Army" and "Hero", leads nowhere. A District or a Population does, and its preview says what it is. */
export const withoutTerms = (text: Text): Text => text.flatMap((piece) => (piece.link?.kind === "term" ? withoutLinks([piece]) : piece));

/** The game ends some of its tasks with one, and in a list more is said behind them. */
export const withoutFullStop = (text: Text): Text =>
  text.map((piece, index) => (index === text.length - 1 ? { ...piece, text: piece.text?.replace(/\.\s*$/, "") } : piece));

/** The one thing that all of them have in common, or undefined. */
export function sameOfAll<T>(tasks: QuestTask[], of: (task: QuestTask) => T): T | undefined {
  const [first, ...others] = tasks.map(of);
  return others.every((other) => other === first) ? first : undefined;
}

/** What has to hold for it, behind the outcome that it is about. Undefined: it always comes. */
export function conditionOf({ onlyIf }: Outcome): string | undefined {
  // Who has it already gets something else instead, and that one says so.
  if (!onlyIf || onlyIf.had === false) return undefined;
  if (onlyIf.had) return "instead if you already have it";
  if (onlyIf.factions.length > 0) return `${onlyIf.not ? "not for" : "only for"} the ${allOf(onlyIf.factions.map(({ name }) => name))}`;
  return onlyIf.text && `if ${onlyIf.text}`;
}

const kinds: Partial<Record<QuestGroup, string>> = {
  awakening: "Awakening Quest",
  curiosity: "World Quest",
  hero: "World Quest",
  tutorial: "Tutorial",
  village: "Pacification Quest",
};

/** What a quest outside a story is, and who gives it: "Pacification Quest", "Marsh Choir". */
export const kindInWords = ({ group, minorFaction }: Pick<QuestAnswer, "group" | "minorFaction">) => [
  (group && kinds[group]) ?? "Quest",
  minorFaction?.name,
];

/** Who gets it: "Only for the Tahuks". Undefined: everybody. */
export function forWhomInWords({ onlyFor, notFor }: Pick<TalkPage, "onlyFor" | "notFor">): string | undefined {
  if (onlyFor.length > 0) return `Only for ${theFactions(onlyFor)}`;
  return notFor.length > 0 ? `Not for ${theFactions(notFor)}` : undefined;
}

/** Not everybody hears it. */
export const isNotAlways = ({ onlyWith, onlyIf }: TalkPage) => onlyWith.length > 0 || !!onlyIf;

/** What has to hold for a page, after "only". Undefined: nothing, or nothing that the game has a name for. */
export const caseOf = ({ onlyWith, onlyIf }: TalkPage): string | undefined =>
  allOf([
    ...onlyWith.map(({ faction, other }) => `if ${other ? "another empire" : "an empire in the game"} plays the ${faction.name}`),
    ...(onlyIf?.text ? [onlyIf.text] : []),
  ]) || undefined;

/** The same for two outcomes that bring the same. */
export const inOneWord = (outcome: Outcome) => JSON.stringify({ ...outcome, onlyIf: conditionOf(outcome) });

/** "Warriors only". Undefined where every Hero can wear it. */
export function wearersOf({ wornOnlyBy }: Outcome, item: Ref): string | undefined {
  const heroClass = wornOnlyBy?.[item.key];
  return heroClass && `${heroClass}s only`;
}

export const isLoss = ({ gain }: Outcome) => gain === false;

/** Who can get a quest: "Reed Folk and custom factions". A long list is shorter by those who cannot. */
export function ownersInWords({ factions, customFaction }: Pick<QuestRow, "factions" | "customFaction">, all?: Ref[]): string {
  if (!factions) return "all factions";
  const others = customFaction ? exceptionsOf(factions, all) : [];
  if (others.length > 0) return `all factions except ${theFactions(others)}`;
  return allOf([...factions.map(({ name }) => name), ...(customFaction ? ["custom factions"] : [])]);
}

const speakers: Partial<Record<TalkPage["by"]["role"], string>> = {
  councilor: "Your councilor",
  hero: "Your Hero",
  leader: "Your leader",
  minorFaction: "The minor faction",
  notable: "Your Notable",
  // Whoever leads the other factions says nothing: the game means the one who stands beside the leader.
  advisor: "Your advisor",
  startingHero: "Your Hero",
};

/** Who says it. Undefined for the narrator. */
export const speakerInWords = ({ by: { role, name } }: TalkPage) => name ?? speakers[role];
