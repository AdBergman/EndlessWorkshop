import type { WordsAnswer } from "@/game/codexTypes";
import { search } from "@/game/sentences";
import type { Ref, Text } from "@/game/types";
import { byName } from "../lists";

type Word = WordsAnswer["words"][number];

/** A word with one sentence. */
interface OneWord {
  name: string;
  ref: Ref;
  says?: Text;
  /** What is left to read under its row. */
  rest?: Text;
  /** Neither its text nor its entry has more. */
  saysAll: boolean;
  see?: undefined;
}

/** A row of the dictionary: a word, or a part of a name that leads to the whole name. */
export type WordRow = OneWord | { name: string; ref?: undefined; says?: undefined; see: Ref[] };

const endOfSentence = /(?<=[.!?])\s+(?=\S)|\n+/g;

const plain = (text: Text) => text.map((piece) => piece.text ?? "").join("");

/** The text of the game, sentence by sentence. Its icons and links stay in it. */
export function inSentences(text: Text): Text[] {
  const whole = plain(text);
  const ends = [...whole.matchAll(endOfSentence)].map(({ index, 0: space }) => ({ last: index, next: index + space.length }));
  const starts = [0, ...ends.map(({ next }) => next)];
  return starts.map((start, index) => cut(text, start, ends[index]?.last ?? whole.length)).filter((sentence) => sentence.length > 0);
}

/** What stands between two letters of a text, counted over all its pieces. */
function cut(text: Text, from: number, to: number): Text {
  let at = 0;
  return text.flatMap((piece) => {
    const start = at;
    if (!piece.text) return start >= from && start <= to ? [piece] : [];
    at += piece.text.length;
    const [first, last] = [Math.max(from - start, 0), Math.min(to, at) - start];
    if (first >= last) return [];
    // Its icon stands before the whole piece.
    return [{ ...piece, text: piece.text.slice(first, last), icon: first === 0 ? piece.icon : undefined }];
  });
}

/** The first sentence and the rest. A text without a full stop is a list, and says something only as a whole. */
function inTwo(text: Text): [first: Text, rest?: Text] {
  const [first = text] = inSentences(text);
  if (!/[.!?]\s*$/.test(first.at(-1)?.text ?? "")) return [text];
  const whole = plain(text);
  const rest = whole.slice(plain(first).length).trimStart();
  return rest ? [first, cut(text, whole.length - rest.length, whole.length)] : [first];
}

/** @param sentence that a search has found in it. The first one stands there otherwise. */
function rowOf({ ref, text, saysAll }: Word, sentence?: Text): OneWord {
  const [first, more] = text ? inTwo(text) : [];
  const says = sentence ?? first;
  // The rest is worth reading only after what comes before it.
  const rest = first && says && plain(says) !== plain(first) ? text : more;
  return { name: ref.name, ref, says, rest, saysAll: !!saysAll && !rest };
}

/** Every word by name, and every name of several words also under its other parts, so that "Vocation" leads to Population Vocation. */
export function allRows(words: Word[]): WordRow[] {
  const rows: WordRow[] = words.map((word) => rowOf(word));
  return [...rows, ...partsOfNames(words)].sort((a, b) => byName({ ref: asRef(a) }, { ref: asRef(b) }));
}

const asRef = ({ name }: WordRow): Ref => ({ kind: "term", key: name, name });

/** Only parts that begin with a capital letter, as "Realm" in Sacrifice for the Realm, and that no word of the game begins with. */
function partsOfNames(words: Word[]): WordRow[] {
  const names = words.map(({ ref }) => ref.name.toLowerCase());
  const parts = new Map<string, { name: string; see: Map<string, Ref> }>();
  for (const { ref } of words) {
    const others = (ref.name.replace(/\(.*\)/, "").match(/[\p{L}'’]+/gu) ?? []).slice(1);
    for (const name of others.filter((part) => /^\p{Lu}.{3}/u.test(part))) {
      const one = name.toLowerCase().replace(/s$/, "");
      if (names.some((other) => other.startsWith(one))) continue;
      const part = parts.get(one) ?? { name, see: new Map() };
      parts.set(one, part);
      if (!part.see.has(ref.name)) part.see.set(ref.name, ref);
    }
  }
  return [...parts.values()].map(({ name, see }) => ({ name, see: [...see.values()] }));
}

/** A player asks with the verb, and the game explains the noun: "retaliate" is a question for Retaliation too. The site's search does the same. */
export function withItsNoun(question: string, words: Word[]): string {
  const stem = question.toLowerCase().replace(/e?s?$/, "");
  const noun = words.find(({ ref }) => [`${stem}ion`, `${stem}ation`].includes(ref.name.toLowerCase()));
  return noun ? `${question}, ${noun.ref.name}` : question;
}

/** The words with this in their name, then those that say it, each with the sentence that does. */
export function findWords(question: string, words: Word[]): WordRow[] {
  const names = search(question, words, () => true, ({ ref }) => ({ name: ref.name, names: [ref.name], who: [], does: [] })).found;
  const { found, foundIn } = search(question, words, () => true, ({ ref, text = [] }) => ({
    name: ref.name,
    names: [ref.name],
    who: [],
    does: [{ ref, effects: inSentences(text).map((sentence) => ({ text: sentence })) }],
  }));
  const others = found.filter((word) => !names.includes(word));
  return [
    ...names.map((word) => rowOf(word)),
    ...others.map((word) => rowOf(word, foundIn.find((place) => place.ref.key === word.ref.key)?.lines[0].text)),
  ];
}

/** The rows under their first letters. */
export function byLetter(rows: WordRow[]): { letter: string; rows: WordRow[] }[] {
  const letters = new Map<string, WordRow[]>();
  for (const row of rows) {
    const letter = row.name[0].toUpperCase();
    letters.set(letter, [...(letters.get(letter) ?? []), row]);
  }
  return [...letters].map(([letter, its]) => ({ letter, rows: its }));
}
