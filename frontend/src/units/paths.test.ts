import { units as backendAnswer } from "@/game/answers/units";
import { amountInWords } from "@/game/price";
import type { Cost, Ref } from "@/game/types";
import type { Unit } from "@/game/unitTypes";
import { areWholeLines, firstEraOf, inLines, priceAt, priceEra, recruitingByEra, strokesOf, strokesUnder, wholePrice, withPaths } from "./paths";

const ref = (name: string): Ref => ({ kind: "unit", key: name, name });
const price = (amount: number, currency: string, more: Partial<Cost> = {}): Cost => ({
  purpose: "upgrade",
  amount,
  currency: { kind: "term", key: currency, name: currency },
  ...more,
});
const recruiting = (amount: number, fromEra: number) => price(amount, "Labour", { purpose: "recruit", fromEra });

function unit(name: string, from: string | undefined, more: Partial<Unit>): Unit {
  const [{ evolvesFrom: _, era: __, ...any }] = backendAnswer.units;
  return { ...any, ref: ref(name), ...(from && { evolvesFrom: ref(from) }), fromTheStart: false, ...more };
}

const litter = [
  unit("Litter", undefined, { era: 2, costs: [recruiting(300, 1), recruiting(480, 3), recruiting(1229, 5)] }),
  unit("Old Litter", "Litter", { era: 3, costs: [price(400, "Dust")] }),
  unit("Ancient Litter", "Old Litter", { era: 5, costs: [price(15, "Oil"), price(600, "Dust")] }),
];
const named = (units: Unit[], name: string) => withPaths(units).find((one) => one.ref.name === name)!;
const inWords = (costs: Cost[]) => costs.map((cost) => `${amountInWords(cost)} ${cost.currency.name}`).join(", ");

describe("the path to a unit", () => {
  it("begins with its base form", () => {
    expect(named(litter, "Ancient Litter").path.map((form) => form.ref.name)).toEqual(["Litter", "Old Litter", "Ancient Litter"]);
  });

  it("ends when the data goes round in a circle", () => {
    const circle = [unit("Egg", "Hen", {}), unit("Hen", "Egg", {})];
    expect(named(circle, "Hen").path.map((form) => form.ref.name)).toEqual(["Egg", "Hen"]);
  });

  it("begins at the start only when all of its forms do", () => {
    const late = [unit("Horror", undefined, {}), unit("Rider", "Horror", { fromTheStart: true })];
    expect(named(late, "Rider").fromTheStart).toBe(false);
  });

  it("costs one sum for each currency, in the order the path needs them, at the prices of an Era", () => {
    const { path } = named(litter, "Ancient Litter");
    expect(inWords(wholePrice(path, 2))).toBe("300 Labour, 1,000 Dust, 15 Oil");
    expect(inWords(wholePrice(path, 6))).toBe("1,229 Labour, 1,000 Dust, 15 Oil");
  });

  it("has the prices of the first Era in which it can begin, unless a later one is wanted", () => {
    const last = named(litter, "Ancient Litter");
    expect([priceEra(last), priceEra(last, 1), priceEra(last, 4)]).toEqual([2, 2, 4]);
    expect(priceEra(named([unit("Pilgrim", undefined, { costs: [recruiting(450, 1)] })], "Pilgrim"))).toBe(1);
  });

  it("can be compared with others in the first Era in which all of them can be had", () => {
    const [base, , last] = withPaths(litter);
    const unknown = named([unit("Pilgrim", undefined, { era: undefined, costs: [recruiting(450, 3)] })], "Pilgrim");
    expect([firstEraOf(base), firstEraOf(base, last), firstEraOf(base, unknown)]).toEqual([2, 5, 3]);
  });

  it("never adds a price that looks like a leftover, or one that is a rule", () => {
    const doubtful = price(600, "Dust", { purpose: "recruit", notConfirmed: true });
    const rule: Cost = { purpose: "upgrade", rule: "40 + 10 × Posts", currency: price(0, "Stone").currency };
    const { path } = named(
      [
        unit("Beast", undefined, { era: 3, costs: [recruiting(720, 3), doubtful] }),
        unit("Big Beast", "Beast", { costs: [price(500, "Dust"), rule] }),
      ],
      "Big Beast",
    );
    expect(priceAt(path[0], 3)).toContain(doubtful);
    expect(inWords(wholePrice(path, 3))).toBe("720 Labour, 500 Dust, (40 + 10 × Posts) Stone");
  });

  it("lists what recruiting costs in every Era in which the unit can be had", () => {
    const lines = recruitingByEra(named(litter, "Litter")).map(({ from, to, costs }) => [from, to, inWords(costs)]);
    expect(lines).toEqual([
      [2, 2, "300 Labour"],
      [3, 4, "480 Labour"],
      [5, undefined, "1,229 Labour"],
    ]);
  });
});

describe("the upgrade lines", () => {
  const of = (kind: Ref["kind"], name: string) => ({ faction: { ...ref(name), kind } });
  const [hills, woods, ants] = [of("majorFaction", "Hills"), of("majorFaction", "Woods"), of("minorFaction", "Ants")];
  const rows = inLines(
    withPaths([
      unit("Stray", undefined, { faction: undefined }),
      unit("Digger", undefined, ants),
      unit("Late", undefined, { ...woods, era: 3, fromTheStart: false }),
      unit("Guard", undefined, { ...woods, era: 1, fromTheStart: false }),
      unit("Harrier", "Guard", woods),
      unit("Herald", "Guard", woods),
      unit("Clarion", "Herald", woods),
      unit("Protector", "Herald", woods),
      unit("Champion", "Protector", woods),
      unit("Giant", undefined, hills),
    ]),
  );
  const names = rows.map(({ ref: { name } }) => name);
  const called = (name: string) => rows[names.indexOf(name)];

  it("stand by faction and Era, every form above what it becomes", () => {
    expect(names).toEqual(["Giant", "Guard", "Harrier", "Herald", "Clarion", "Protector", "Champion", "Late", "Digger", "Stray"]);
  });

  it("are drawn beside the names", () => {
    expect(rows.slice(1, 8).map((row) => strokesOf(row, rows).join(" "))).toEqual([
      "",
      "fork",
      "end",
      "none fork",
      "none end",
      "none none end",
      "",
    ]);
    expect(strokesUnder(called("Guard"), rows)).toEqual(["past"]);
    expect(strokesUnder(called("Clarion"), rows)).toEqual(["none", "past"]);
    expect(strokesUnder(called("Champion"), rows)).toEqual(["none", "none", "none"]);
  });

  it("are not drawn when a form in the middle is missing", () => {
    expect(areWholeLines(rows)).toBe(true);
    expect(areWholeLines(rows.filter((row) => row !== called("Harrier")))).toBe(true);
    expect(areWholeLines(rows.filter((row) => row !== called("Herald")))).toBe(false);
  });

  it("begin anew where a unit becomes something of another kind with a picture of its own", () => {
    const larva = unit("Unit_Necrophage_Swarm_Larva", undefined, { unitClass: ref("Swarm") });
    const behemoth = unit("Unit_Necrophage_Behemoth", "Unit_Necrophage_Swarm_Larva", { unitClass: ref("Big") });
    const [one, other] = inLines(withPaths([behemoth, larva]));
    expect([one.line, other.line]).toEqual([one, other]);
  });
});
