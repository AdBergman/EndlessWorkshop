import { joinAlike } from "./joinedLines";
import type { EffectLine, Text } from "./types";
import { textInWords } from "./words";

/** "+2| Food on City": the picture stands before the second part. */
const line = (words: string, more: Partial<EffectLine> = {}): EffectLine => {
  const [amount, name, ...rest] = words.split("|");
  const text: Text = name === undefined ? [{ text: amount }] : [{ text: amount }, { text: name, icon: "Some" }, ...rest.map((text) => ({ text }))];
  return { text, ...more };
};
const joined = (...lines: EffectLine[]) => joinAlike(lines).map(({ text }) => textInWords(text).replace(/ +/g, " "));

describe("lines that say the same of several things", () => {
  it.each([
    [["+30| Food on City", "+30| Dust on City", "+30| Movement Points on City"], ["+30 Food, Dust, Movement Points on City"]],
    [["-20%| Food", "-20%| Dust"], ["-20% Food, Dust"]],
    [["+2| Citizens slot on |City Hall", "+2| Artisans slot on |City Hall"], ["+2 Citizens, Artisans slot on City Hall"]],
  ])("are one line: %j", (lines, one) => {
    expect(joined(...lines.map((words) => line(words)))).toEqual(one);
  });

  it.each([
    ["another amount", line("+2| Food"), line("+3| Dust")],
    ["another target", line("+2| Food on City"), line("+2| Dust on Camp")],
    ["another condition", line("+2| Food on City if happy"), line("+2| Dust on City")],
    ["a heading over only one of them", line("+2| Food"), line("+2| Dust", { under: true })],
    ["another amount than its text says", line("+2| Food"), line("+2| Dust", { really: { amount: "3" } })],
    ["no amount", line("Loses| Food"), line("Loses| Dust")],
    ["no picture", line("+2 Food on City"), line("+2 Dust on City")],
  ])("stay apart with %s", (_, first, second) => {
    expect(joinAlike([first, second])).toEqual([first, second]);
  });

  it("stay apart where another one stands between them", () => {
    expect(joined(line("+2| Food"), line("Waits"), line("+2| Dust"))).toEqual(["+2 Food", "Waits", "+2 Dust"]);
  });
});
