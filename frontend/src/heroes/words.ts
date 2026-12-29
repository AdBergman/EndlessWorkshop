import { theFactions } from "@/game/forWhom";
import type { CouncilorEffect, Hero } from "@/game/heroTypes";
import { joinAlike } from "@/game/joinedLines";
import { sentencesOf } from "@/game/sentences";
import { answerInWords, wayOf } from "@/game/sources";
import type { EffectLine, Ref, Source, Text } from "@/game/types";

/* What the rows, the details and the skill tree say in the same words. */

/** "7 heroes", "1 hero". */
export const counted = (amount: number, one: string, many = `${one}s`) => `${amount.toLocaleString("en")} ${amount === 1 ? one : many}`;

/** Several of a class: "Archers". */
export const plural = (name: string) => `${name}s`;

export const lineInWords = (line: EffectLine) => line.text.map((piece) => piece.text ?? "").join("").trim();

/** The text of a class can say the same twice: each condition once, and under it each line once. */
export function withoutRepeats(effects: EffectLine[]): EffectLine[] {
  const sentences = new Map<string, Map<string, EffectLine>>();
  for (const sentence of sentencesOf(effects)) {
    const condition = lineInWords(sentence[0]);
    const known = sentences.get(condition) ?? [];
    sentences.set(condition, new Map([...known, ...sentence.map((line) => [lineInWords(line), line] as const)]));
  }
  return [...sentences.values()].flatMap((lines) => [...lines.values()]);
}

/** A faction begins its game with this hero. */
export const startsWith = (hero: Hero, faction: Pick<Ref, "key"> | undefined) =>
  hero.sources.some(({ way, onlyFor }) => way === "startingArmy" && onlyFor.some((one) => one.key === faction?.key));

/**
 * How a hero comes to a faction, or without one to its own: "Starting Hero", "Mercenary", "Hero Draft", "Quest: A Long Way".
 */
export function waysInWords(hero: Hero, faction: Ref | undefined): string[] {
  const { sources } = hero;
  const has = (way: Source["way"]) => sources.find((source) => source.way === way);
  const [market, draft] = [has("market"), has("draw")];
  const needsPopulation = hero.drawnWithPopulation && faction && faction.key !== hero.faction?.key;
  return [
    startsWith(hero, faction ?? hero.faction) && "Starting Hero",
    market && wayOf(market),
    draft && wayOf(draft) + (needsPopulation && market ? " with their Population" : ""),
    ...questsInWords(hero, faction),
  ].filter((words) => typeof words === "string");
}

/** The quests of one faction together. For whom they are is said when the row does not say it already. */
function questsInWords({ sources, faction: own }: Hero, faction: Ref | undefined): string[] {
  const quests = new Map<string, string[]>();
  for (const source of sources) {
    const { from, name = from?.name ?? "no name known", onlyFor } = source;
    if (source.way !== "quest") continue;
    const others = onlyFor.filter((one) => one.key !== own?.key && one.key !== faction?.key);
    const whose = others.length > 0 ? ` of ${theFactions(others)}` : "";
    quests.set(whose, [...(quests.get(whose) ?? []), source.answer ? `${name}, ${answerInWords(source)}` : name]);
  }
  return [...quests].map(([whose, names]) => `${names.length > 1 ? "Quests" : "Quest"}${whose}: ${names.join(", ")}`);
}

/** "From level 4". 0 is from the start. */
export const levelInWords = (level: number) => (level === 0 ? "From the start" : `From level ${level}`);

/** Whether a row says all that a Councilor gives. More lines are cut short, or one row would be as high as three. */
export const fitsInRow = ({ effects }: Pick<CouncilorEffect, "effects">) => joinAlike(effects).length <= 4;

/** A text without the lines that all the others have too, such as "This is one of the four Hero Attributes". */
export function ownLinesOf(text: Text, all: Text[]): Text {
  const lines = (one: Text): Text[] => {
    const result: Text[] = [[]];
    for (const piece of one) {
      const [first, ...others] = (piece.text ?? "").split("\n");
      result.at(-1)!.push({ ...piece, text: first });
      result.push(...others.map((words) => [{ ...piece, icon: undefined, text: words }]));
    }
    return result;
  };
  const words = (line: Text) => lineInWords({ text: line });
  const others = all.map((one) => lines(one).map(words));
  return lines(text)
    .filter((line) => words(line) && !others.every((other) => other.includes(words(line))))
    .flatMap((line, index) => (index > 0 ? [{ text: " " }, ...line] : line));
}
