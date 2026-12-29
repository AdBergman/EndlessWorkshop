import json from "./gameWords.json";
import type { Piece, Ref, Text } from "./types";

/** The game explains these words, but its lines leave them without a link. A test with the real game file holds that each has its entry. */
export type GameWord = keyof typeof json;

export const gameWord = (key: GameWord): Ref => ({ kind: "term", key, name: json[key].name });

const termOf = new Map(
  (Object.keys(json) as GameWord[]).flatMap((key) => json[key].words.map((word): [string, Ref] => [word, gameWord(key)])),
);

/** In a longer name the word means something else: "Archite Extractor", "Protectorate Slot". But Dust Upkeep is Upkeep. */
const alone = new RegExp(
  `(?<![\\p{L}\\p{N}'’-])(?<!\\p{Lu}[\\p{L}'’]* )(?<word>${[...termOf.keys()].join("|")})(?![\\p{L}\\p{N}'’-]| \\p{Lu})`,
  "u",
);

/** The piece in parts, where such a word in it is a link. */
export function explained(piece: Piece): Text {
  if (piece.link || !piece.text) return [piece];
  const found = alone.exec(piece.text.replace("Dust Upkeep", "dust Upkeep"));
  const word = found?.groups?.word;
  if (!found || !word) return [piece];
  const [before, after] = [piece.text.slice(0, found.index), piece.text.slice(found.index + word.length)];
  return [
    ...(before || piece.icon ? [{ ...piece, text: before }] : []),
    { ...piece, icon: undefined, text: word, link: termOf.get(word) },
    ...(after ? explained({ ...piece, icon: undefined, text: after }) : []),
  ];
}
