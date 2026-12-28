import type { EffectLine, Ref } from "./types";

/* The search of a page. It looks into the names of a thing, and into what the game's sentences say about it. */

/** What a search reads of a thing. */
export interface Searchable {
  /** Its own name. */
  name: string;
  /** Every name that leads to it. */
  names: string[];
  /** Those of the names that may also stand beside the words of a sentence: "tahuks against flying". */
  who: string[];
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
  /** The parts that find nothing at all, while others do. */
  notFound: string[];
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
  if (parts.length === 0) return { found: things.filter(isInside), foundIn: [], onlyOutside: [], notFound: [], more: 0 };

  const known = things.map(read);
  const saysOf = parts.map((part) => {
    // What only stands inside words, such as "sight" in "Keensight", is looked for when no word begins like it.
    const isBegun = known.some((one) => foundBy(part, one, beginsIn));
    return known.map((one) => (isBegun ? foundBy(part, one, beginsIn, true) : foundBy(part, one, standsIn)));
  });
  const hits = things
    .map((thing, index) => ({ thing, isIn: isInside(thing), byPart: saysOf.map((says) => says[index]) }))
    .filter(({ byPart }) => byPart.some(Boolean));
  const isOutside = parts.map((_, index) => !hits.some(({ isIn, byPart }) => isIn && byPart[index]));
  const isFound = parts.map((_, index) => hits.some(({ byPart }) => byPart[index]));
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
    onlyOutside: parts.filter((_, index) => isOutside[index] && isFound[index]),
    notFound: hits.length > 0 ? parts.filter((_, index) => !isFound[index]) : [],
    more: hits.length - shown.length,
  };
}

/** What readers write, and what the game says instead. */
const gameWords: Record<string, string> = { against: "attacking", vs: "attacking" };

/**
 * What says that a thing is meant by a part of a question; empty when only its names do. Undefined: it is not meant.
 * All words stand in its names, or all of them in one sentence, except those that say who it is.
 * @param has how a word of the question has to stand in a text
 * @param alsoInName a word of four letters may also stand inside a word of its own name: "swarm" in "Great Sandswarm"
 */
function foundBy(
  part: string,
  { name, names, who, does }: Searchable,
  has: (text: string, word: string) => boolean,
  alsoInName = false,
): Searchable["does"] | undefined {
  const words = plain(part).split(/\s+/).filter(Boolean);
  const [allNames, itself] = [names, who].map((some) => plain(some.join(" ")));
  const others = words.filter((word) => !has(itself, word));
  const saysIt = (sentence: EffectLine[]) => {
    const text = plain(sentence.map(textOf).join(" "));
    return others.every((word) => has(text, word) || (gameWords[word] && has(text, gameWords[word])));
  };
  const says = does.flatMap(({ ref, effects }) => {
    const found = others.length > 0 ? sentencesOf(effects).filter(saysIt).flat() : [];
    return found.length > 0 ? { ref, effects: found } : [];
  });
  const isNamed = (word: string) => has(allNames, word) || (alsoInName && word.length >= 4 && standsIn(plain(name), word));
  return says.length > 0 || words.every(isNamed) ? says : undefined;
}

const standsIn = (text: string, word: string) => text.includes(word);

/** Whether a word of the text begins like this: "dust" is not in "Industry". */
function beginsIn(text: string, word: string): boolean {
  let at = text.indexOf(word);
  while (at > 0 && letter.test(text[at - 1])) at = text.indexOf(word, at + 1);
  return at >= 0;
}
const letter = /[\p{L}\p{N}]/u;

/** A sentence is a condition with the lines under it: "When attacking a Flying Unit:", "Adds 10% Damage". */
export function sentencesOf(effects: EffectLine[]): EffectLine[][] {
  const sentences: EffectLine[][] = [];
  for (const line of effects) {
    if (line.under && sentences.length > 0) sentences.at(-1)!.push(line);
    else sentences.push([line]);
  }
  return sentences;
}

/** As a page prints it and as a reader types it: a phone has another apostrophe, and a page a real minus. */
const plain = (text: string) => text.toLowerCase().replaceAll("’", "'").replaceAll("−", "-").replace(/[:·]/g, " ");
/** With the right amount, which the page prints before a wrong one. */
const textOf = ({ text, really }: EffectLine) =>
  [text.map((piece) => piece.text ?? "").join(""), really?.of, really?.amount].filter(Boolean).join(" ");
