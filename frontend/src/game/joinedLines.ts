import type { EffectLine, Piece, Text } from "./types";
import { textInWords, withMinus } from "./words";

/** It can stand for several lines of the game. */
export interface JoinedLine extends EffectLine {
  /** Those in words, for who takes the table along. */
  each?: string[];
}

/** Every word of a name begins with a capital letter: "Movement Points outside battle" is about Movement Points. */
const nameFirst = /^( *\p{Lu}[\p{L}'’-]*(?: \p{Lu}[\p{L}'’-]*)*)(.*)$/su;

/** "+30", " Food" with its picture, and " on City or Camp". Undefined for a line of another form. */
function partsOf({ text: [amount, named, ...others], really }: EffectLine): { amount: Piece; name: Piece; rest: Text } | undefined {
  if (really || !named?.icon || amount.icon || !/\d/.test(amount.text ?? "")) return undefined;
  const [, name, after] = named.text?.match(nameFirst) ?? [];
  if (!name) return undefined;
  // A piece that stays whole stays the same one: the words behind a status are found by it.
  return after ? { amount, name: { ...named, text: name }, rest: [{ text: after }, ...others] } : { amount, name: named, rest: others };
}

const allButTheName = (line: EffectLine) => {
  const { amount, rest } = partsOf(line) ?? {};
  return amount && JSON.stringify([amount.text, rest, line.under]);
};

/** "+30 Food on City Hall" and "+30 Industry on City Hall" are one line, "+30 Food, Industry on City Hall", where they follow each other. */
export function joinAlike(lines: EffectLine[]): JoinedLine[] {
  const runs: EffectLine[][] = [];
  for (const line of lines) {
    const last = runs.at(-1);
    const alike = allButTheName(line);
    if (last && alike && alike === allButTheName(last[0])) last.push(line);
    else runs.push([line]);
  }
  return runs.map((run) => (run.length > 1 ? inOneLine(run) : run[0]));
}

function inOneLine(run: EffectLine[]): JoinedLine {
  const parts = run.flatMap((line) => partsOf(line) ?? []);
  const [{ amount, rest }] = parts;
  const names = parts.flatMap(({ name }, index) => (index > 0 ? [{ text: ", " }, name] : [name]));
  return { text: [amount, ...names, ...rest], under: run[0].under, each: run.map(({ text }) => withMinus(textInWords(text))) };
}
