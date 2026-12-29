import { treaties } from "@/game/answers/treaties";
import type { Treaty, TreatyCondition } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { canBeDeclaredTo, findTreaties, groupsOf, whyNever } from "./treatyList";

const owl: Ref = { kind: "majorFaction", key: "Owl", name: "Owl Court" };
const reed: Ref = { kind: "majorFaction", key: "Reed", name: "Reed Folk" };
const horn: Ref = { kind: "technology", key: "Horn", name: "Horn" };
const [porridge, loan] = treaties.treaties;

const condition = (some: Partial<TreatyCondition>): TreatyCondition => ({
  text: "",
  side: "proposer",
  mustNot: false,
  factions: [],
  givenBy: [],
  amountNotKnown: false,
  ...some,
});
const never = (treaty: Partial<Treaty>, faction = owl) => whyNever({ ...porridge, ...treaty }, faction).length > 0;

describe("what a faction can never use", () => {
  it("is what shuts it out, or asks for what only others can have", () => {
    expect(never({ conditions: [condition({ mustNot: true, factions: [owl] })] })).toBe(true);
    expect(never({ conditions: [condition({ factions: [reed] })] })).toBe(true);
    expect(never({ conditions: [condition({ givenBy: [{ ref: horn, factions: [reed] }] })] })).toBe(true);
  });

  it("is not what it can still get, or what no faction decides", () => {
    expect(never({ conditions: [condition({ mustNot: true, factions: [reed] })] })).toBe(false);
    expect(never({ conditions: [condition({ factions: [reed], givenBy: [{ ref: horn, factions: [owl] }] })] })).toBe(false);
    expect(never({ conditions: [condition({ thing: horn })] })).toBe(false);
    expect(whyNever({ ...porridge, conditions: [condition({ factions: [reed] })] })).toEqual([]);
  });

  it("is not what it can sign as the other one, or have in another way", () => {
    const conditions = [condition({ factions: [reed] }), condition({ side: "other", mustNot: true, factions: [reed] })];
    expect(never({ conditions, signedByBoth: true })).toBe(false);
    expect(never({ conditions, signedByBoth: true }, reed)).toBe(false);
    expect(never({ conditions })).toBe(true);
    expect(never({ conditions, instead: [condition({ factions: [owl] })] })).toBe(false);
    expect(never({ conditions, instead: [condition({ factions: [reed] })] })).toBe(true);
  });
});

it("can still be declared to a faction that can never declare it, unless its rule is about the other side too", () => {
  const conditions = [condition({ factions: [reed] })];
  const reaches = (some: Partial<Treaty>) => canBeDeclaredTo({ ...porridge, ...some }, owl);
  expect(reaches({ conditions })).toBe(true);
  expect(reaches({ conditions, signedByBoth: true })).toBe(false);
  expect(reaches({ conditions: [...conditions, condition({ side: "other", mustNot: true, factions: [owl] })] })).toBe(false);
  expect(reaches({ conditions: [...conditions, condition({ side: "other", factions: [reed] })] })).toBe(false);
});

it.each([
  ["12 turns", ["Lamp Loan"]],
  ["free", ["Lamp Loan", "Polite Nod"]],
  ["propose 40", ["Loud Bell"]],
  ["cannot be revoked", ["Cold Porridge", "Loud Bell"]],
  ["both sides sign", ["Lamp Loan", "Loud Bell"]],
  ["duration not known", ["Polite Nod"]],
  ["truce of 4 turns", ["Loud Bell"]],
  ["-60", ["Cold Porridge"]],
  ["tribute", ["Loud Bell"]],
  ["researched by the one who proposes", ["Lamp Loan"]],
])("finds what a row or its heading says: %s", (words, found) => {
  expect(findTreaties(treaties, words).found.map(({ ref }) => ref.name)).toEqual(found);
});

it("groups the treaties by when one can use them and who decides, with what a group shares", () => {
  expect(groupsOf(treaties.treaties).map(({ treaties, ...group }) => ({ ...group, names: treaties.map(({ ref }) => ref.name) }))).toEqual([
    {
      title: "Treaties",
      names: ["Lamp Loan"],
      isFreeToPropose: true,
      isForever: false,
      shared: ["in peace, both sides sign", "all free to propose"],
    },
    {
      title: "Declarations",
      names: ["Cold Porridge", "Polite Nod"],
      isFreeToPropose: false,
      isForever: false,
      shared: ["in peace, one side alone"],
    },
    {
      title: "War",
      names: ["Loud Bell"],
      isFreeToPropose: false,
      isForever: true,
      shared: ["only during a war", "none can be revoked", "each brings a truce of 4 turns"],
    },
  ]);
  expect(groupsOf([loan])).toHaveLength(1);
});
