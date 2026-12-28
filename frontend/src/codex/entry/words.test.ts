import type { Cause, StatusFacts } from "@/game/codexTypes";
import type { EffectLine } from "@/game/types";
import { formulasIn, plainLines } from "../plainLines";
import { howItEnds, whomItReaches } from "./words";

const by = (name: string, lasts?: "round" | "battle"): Cause => ({ by: { kind: "ability", key: name, name }, lasts });
const ends = (facts: Partial<StatusFacts>, ...broughtBy: Cause[]) =>
  howItEnds({ ref: { kind: "status", key: "S", name: "S" }, status: { on: "unit", good: false, inBattle: true, ...facts }, broughtBy }).join(" ");

const words = (lines: EffectLine[]) => lines.map(({ text }) => text.map((piece) => piece.text).join(""));

describe("how a status in battle ends", () => {
  const afterTheEnemy = { on: "itself", when: "at the end of the round", onlyIf: ["it is not the turn of this Unit's empire"] } as const;
  const withAHit = { on: "target", when: "after the hit", onlyIf: ["this Unit is the one acting"] } as const;
  const withAStep = { on: "itself", when: "when the unit leaves a tile", onlyIf: ["this Unit is the one acting"] } as const;

  it.each([
    ["It ends with the Battle Round.", [], [by("Flash", "round")]],
    ["It stays until the Battle ends or something takes it away.", [], [by("Flash", "battle")]],
    ["It ends at the end of the enemy's next Battle Round.", [afterTheEnemy], [by("Flash", "battle")]],
    ["It ends at the end of the enemy's next Battle Round.", [afterTheEnemy], []],
    ["It ends with the Battle Round, or earlier with a hit that uses it.", [withAHit], [by("Flash", "round")]],
    // The game's own lines say what ends it: nobody has to read a rule here.
    ["It ends with the Battle Round.", [withAStep], [by("Flash", "round")]],
    ["It stays until the Battle ends or something takes it away.", [withAStep], [by("Flash", "battle")]],
    ["", [withAStep], []],
    ["How long it stays: Not known.", [], []],
  ])("says: %s", (sentence, rules, causes) => {
    expect(ends({ ends: rules.map((rule) => ({ ...rule, onlyIf: [...rule.onlyIf] })) }, ...causes)).toBe(sentence);
  });
});

it("says whose Units stand beside a target, which is an enemy only for a bad status", () => {
  expect(whomItReaches(["target", "alliesBesideTarget"], true)).toBe("the target and enemy Units beside the target");
  expect(whomItReaches(["target", "alliesBesideTarget"], false)).toBe("the target and friendly Units beside the target");
  expect(whomItReaches(["alliesBesideTarget"])).toBe("Units of its army beside the target");
  expect(whomItReaches(["alliesBesideTarget", "enemiesBesideTarget"], true)).toBe("Units beside the target");
  expect(whomItReaches(["target", "enemiesBesideIt"], true)).toBe("the target and enemy Units beside the attacker");
  expect(whomItReaches(["enemiesBesideIt"], true)).toBe("enemy Units beside it");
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
