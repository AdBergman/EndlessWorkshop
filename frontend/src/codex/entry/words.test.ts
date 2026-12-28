import type { Cause, Reach, StatusEnd } from "@/game/codexTypes";
import type { EffectLine } from "@/game/types";
import { formulasIn, plainLines } from "../plainLines";
import { howItEnds, withoutAWrongEnd } from "./ends";
import sameWords from "./sameWords.json";
import { howItComes } from "./words";

const words = (lines: EffectLine[]) => lines.map(({ text }) => text.map((piece) => piece.text).join(""));

/** The encyclopedia is tested against the same cases, so that nobody reads two different things about a status. */
describe("a status in battle", () => {
  it.each(sameWords.ends)("says how it ends: $says", ({ says, ends, causes }) => {
    const broughtBy = Object.entries(causes).map(([name, lasts]): Cause => ({ by: { kind: "ability", key: name, name }, lasts: lasts as Cause["lasts"] }));
    expect(howItEnds({ status: { on: "unit", good: false, inBattle: true, ends: ends as StatusEnd[] | undefined }, broughtBy }).join(" ")).toBe(says);
  });

  it.each(sameWords.reaches)("says who gets it: $says", ({ says, reaches, good }) => {
    expect(howItComes({ reaches: reaches as Reach[] }, !good)).toBe(says);
  });

  it("leaves to the game's text an end that its rules do not have", () => {
    const lines = ["Loses 2 Movement Points", "When Battle Round ends:", "Removes Dazzled"].map((text) => ({ text: [{ text }] }));
    const rule = (when: string): StatusEnd => ({ on: "itself", when, onlyIf: [] });
    const [others, wrongEnd] = withoutAWrongEnd(lines, "Dazzled", { ends: [rule("at the start of the round")] });
    expect(words(others)).toEqual(["Loses 2 Movement Points"]);
    expect(wrongEnd).toBe("When Battle Round ends: Removes Dazzled");
    expect(withoutAWrongEnd(lines, "Dazzled", { ends: [rule("at the end of the round")] })).toEqual([lines]);
    expect(withoutAWrongEnd(lines, "Dazzled")).toEqual([lines]);
  });
});

it("says that whoever hits a Unit gets what a bad status gives for the Damage", () => {
  const line = (text: string, under?: true): EffectLine => ({ text: [{ text }, { text: "Health" }, { text: " equal to 25% of the  Damage dealt" }], under });
  const lines = [line("Recovers "), line("Gains ", true), line("Loses ")];
  expect(words(plainLines(lines, true))).toEqual([
    "Whoever hits this Unit recovers Health equal to 25% of the  Damage dealt",
    "The attacker gains Health equal to 25% of the  Damage dealt",
    "Loses Health equal to 25% of the  Damage dealt",
  ]);
  expect(words(plainLines(lines, false))).toEqual(words(lines));
});

it("says a formula as a sentence, once for all that have the same", () => {
  const share = (name: string, how: string): EffectLine => ({
    text: [{ icon: name, text: ` ${name} ×(1 ${how} muddy Field ÷ (the larger of 1 and 2 × Field))` }],
  });
  const lines = [share("Food", "-"), share("Dust", "-"), { text: [{ text: "+1 Science" }] }, share("Industry", "+")];
  expect(words(plainLines(lines))).toEqual([
    "Less Food and Dust, the more of the Fields are muddy: with half of them muddy, 25% less",
    "+1 Science",
    "More Industry, the more of the Fields are muddy: with half of them muddy, 25% more",
  ]);
  expect(formulasIn(lines)).toEqual([
    "×(1 − muddy Field ÷ (the larger of 1 and 2 × Field))",
    "×(1 + muddy Field ÷ (the larger of 1 and 2 × Field))",
  ]);

  const loss = [{ text: [{ text: "-(5 - what lessens this loss) " }, { text: "Approval per Native Population" }] }];
  expect(words(plainLines(loss))).toEqual(["Takes up to 5 Approval per Native Population, and less where something lessens this loss"]);
  expect(formulasIn(loss)).toEqual(["−(5 − what lessens this loss) Approval per Native Population"]);
});
