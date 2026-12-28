import { treaties } from "@/game/answers/treaties";
import type { Treaty, TreatyCondition } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { groupsOf, whyNever } from "./treatyList";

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

it("groups the treaties by when one can use them and who decides, with what a group shares", () => {
  expect(groupsOf(treaties.treaties).map(({ treaties, ...group }) => ({ ...group, names: treaties.map(({ ref }) => ref.name) }))).toEqual([
    { title: "In peace, both sides sign", names: ["Lamp Loan"], isFreeToPropose: true, isForever: false, truce: undefined },
    { title: "In peace, you decide alone", names: ["Cold Porridge", "Polite Nod"], isFreeToPropose: false, isForever: false, truce: undefined },
    { title: "During a war", names: ["Loud Bell"], isFreeToPropose: false, isForever: true, truce: 4 },
  ]);
  expect(groupsOf([loan])).toHaveLength(1);
});
