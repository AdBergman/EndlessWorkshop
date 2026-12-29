import { linkedOnce } from "./linkedOnce";
import type { EffectLine } from "./types";

const damage = { kind: "concept" as const, key: "Damage", name: "Damage" };
const line = (text: string, more: Partial<EffectLine> = {}) => ({ text: [{ text }, { link: damage }], ...more }) as EffectLine;
const plain = (text: string) => ({ text: [{ text }, { text: "Damage" }] });

it("keeps the first link to a thing, and the words of the others", () => {
  expect(linkedOnce([line("Adds 2 "), line("Deals 3 ")])).toEqual([line("Adds 2 "), plain("Deals 3 ")]);
});

it("does not count the words of a line that is not printed", () => {
  const wrong = line("Adds 2 ", { really: { amount: "+3" } } as Partial<EffectLine>);
  expect(linkedOnce([wrong, line("Deals 3 ")])).toEqual([wrong, line("Deals 3 ")]);
});
