import type { Text } from "@/game/types";
import { allRows, findWords, inSentences, withItsNoun } from "./wordList";

const word = (name: string, ...text: Text) => ({ ref: { kind: "term" as const, key: name, name }, text });
const plain = (text: Text) => text.map((piece) => piece.text).join("");
const reed = { kind: "term" as const, key: "Reed", name: "Reed" };

const words = [
  word("Wick", { text: "It burns. It is cut from " }, { text: "reeds", link: reed, icon: "leaf" }, { text: ". 1.5 of them last a night." }),
  word("Public Wish", { text: "What the choir asks for" }, { text: "\n" }, { text: "Bread" }),
  word("Retaliation", { text: "A blow in return." }),
  word("AI", { text: "Nobody plays it." }),
];

it("keeps the icons and links of a sentence, and does not end it at a number", () => {
  const [first, second, third] = inSentences(words[0].text);

  expect(plain(first)).toBe("It burns.");
  expect(second).toEqual([{ text: "It is cut from " }, { text: "reeds", link: reed, icon: "leaf" }, { text: "." }]);
  expect(plain(third)).toBe("1.5 of them last a night.");
});

it("says the first sentence, or all of a list, and leads from a part of a name to the whole", () => {
  expect(allRows(words).map((row) => [row.name, row.see ? row.see.map(({ name }) => name) : plain(row.says ?? [])])).toEqual([
    ["AI", "Nobody plays it."],
    ["Public Wish", "What the choir asks for\nBread"],
    ["Retaliation", "A blow in return."],
    ["Wick", "It burns."],
    ["Wish", ["Public Wish"]],
  ]);
});

it("finds names first, and shows of the others the sentence with the words", () => {
  const found = (question: string) => findWords(withItsNoun(question, words), words).map((row) => [row.name, plain((!row.see && row.says) || [])]);

  expect(found("wi")).toEqual([
    ["Wick", "It burns."],
    ["Public Wish", "What the choir asks for\nBread"],
  ]);
  expect(found("night")).toEqual([["Wick", "1.5 of them last a night."]]);
  expect(found("retaliate")).toEqual([["Retaliation", "A blow in return."]]);
  expect(found("moth")).toEqual([]);
});
