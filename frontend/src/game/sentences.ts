import type { EffectLine, Ref } from "./types";

/* The search of a page. It looks into the names of a thing, and into what the game's sentences say about it. */

/** What a search reads of a thing. */
export interface Searchable {
  /** Every name that leads to it. */
  names: string[];
  /** Those of the names that may also stand beside the words of a sentence: "tahuks against flying". */
  who: string[];
  /** What kind of thing it is. Only the beginning of these is looked at: "fen" is no Defender. */
  kinds?: string[];
  /** What it does, and what says so: its class, or one of its abilities. */
  does: { ref: Ref; effects: EffectLine[] }[];
}

export interface FoundIn {
  ref: Ref;
  /** The sentences with the words. */
  lines: EffectLine[];
  /** So many things are found by them. */
  count: number;
}

export interface SearchResult<Thing> {
  found: Thing[];
  /** What says it, the most frequent first. */
  foundIn: FoundIn[];
  /** The parts of the question that find nothing inside the filters. What they find outside is among the found. */
  onlyOutside: string[];
  /** So many more would be found without the filters. */
  more: number;
}

/**
 * Looks for things inside the filters, and for what is not there also outside them.
 * @param question a comma in it means "or"
 */
export function search<Thing>(
  question: string,
  things: Thing[],
  isInside: (thing: Thing) => boolean,
  read: (thing: Thing) => Searchable,
): SearchResult<Thing> {
  const parts = question.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return { found: things.filter(isInside), foundIn: [], onlyOutside: [], more: 0 };

  const hits = things
    .map((thing) => {
      const known = read(thing);
      return { thing, isIn: isInside(thing), byPart: parts.map((part) => foundBy(part, known)) };
    })
    .filter(({ byPart }) => byPart.some(Boolean));
  const isOutside = parts.map((_, index) => !hits.some(({ isIn, byPart }) => isIn && byPart[index]));
  const shown = hits.filter(({ isIn, byPart }) => byPart.some((says, index) => says && (isIn || isOutside[index])));

  const foundIn = new Map<string, { ref: Ref; lines: EffectLine[]; things: Set<Thing> }>();
  for (const { thing, byPart } of shown) {
    for (const { ref, effects } of byPart.flatMap((says) => says ?? [])) {
      const one = foundIn.get(ref.key) ?? { ref, lines: effects, things: new Set() };
      foundIn.set(ref.key, one);
      one.things.add(thing);
    }
  }
  return {
    found: shown.map(({ thing }) => thing),
    foundIn: [...foundIn.values()]
      .map(({ ref, lines, things }) => ({ ref, lines, count: things.size }))
      .sort((a, b) => b.count - a.count),
    onlyOutside: parts.filter((_, index) => isOutside[index] && hits.some(({ byPart }) => byPart[index])),
    more: hits.length - shown.length,
  };
}

/** What readers write, and what the game says instead. */
const gameWords: Record<string, string> = { against: "attacking", vs: "attacking" };

/**
 * What says that a thing is meant by a part of a question; empty when only its names do. Undefined: it is not meant.
 * All words stand in its names, or all of them in one sentence, except those that say who it is.
 */
function foundBy(part: string, { names, who, kinds = [], does }: Searchable): Searchable["does"] | undefined {
  const words = part.toLowerCase().split(/\s+/);
  const [allNames, itself] = [names, who].map((some) => some.join(" ").toLowerCase());
  const others = words.filter((word) => !itself.includes(word));
  const saysIt = (sentence: EffectLine[]) => {
    const text = sentence.map(textOf).join(" ").toLowerCase();
    return others.every((word) => text.includes(word) || (gameWords[word] && text.includes(gameWords[word])));
  };
  const says = does.flatMap(({ ref, effects }) => {
    const found = others.length > 0 ? sentencesOf(effects).filter(saysIt).flat() : [];
    return found.length > 0 ? { ref, effects: found } : [];
  });
  const isNamed = (word: string) => allNames.includes(word) || kinds.some((kind) => kind.toLowerCase().startsWith(word));
  return says.length > 0 || words.every(isNamed) ? says : undefined;
}

/** A sentence is a condition with the lines under it: "When attacking a Flying Unit:", "Adds 10% Damage". */
export function sentencesOf(effects: EffectLine[]): EffectLine[][] {
  const sentences: EffectLine[][] = [];
  for (const line of effects) {
    if (line.under && sentences.length > 0) sentences.at(-1)!.push(line);
    else sentences.push([line]);
  }
  return sentences;
}

/** With the right amount, which the page prints before a wrong one. */
const textOf = ({ text, really }: EffectLine) =>
  [text.map((piece) => piece.text ?? "").join(""), really?.of, really?.amount].filter(Boolean).join(" ");
