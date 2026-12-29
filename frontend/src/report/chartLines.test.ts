import { leadOf, linesOfAll } from "./chartLines";
import type { EmpireName } from "./empires";
import type { Empire } from "./readReport";

/** The line of each of these factions: "solid", or its dashes. */
function dashesOf(...factions: string[]) {
  const empires = factions.map((key, index): Empire => ({ index, factionKey: key, factionName: null, lastEra: null, eraTurns: [], turns: [] }));
  const names = factions.map((key, index): [number, EmpireName] => [index, { faction: { kind: "majorFaction", key, name: key }, name: key, isYou: index === 0 }]);
  return linesOfAll(empires, names, "score").map(({ dash = "solid" }) => dash);
}

describe("the lines of a game", () => {
  it("are told apart without red and green: two colours that look alike then do not share a dash", () => {
    const [dashed, dotted] = ["8 6", "1 6"];
    // The example of the site.
    expect(dashesOf("Faction_Necrophage", "Faction_LastLord", "Faction_Necrophage", "Faction_Aspect", "Faction_LastLord", "Faction_KinOfSheredyn", "Faction_KinOfSheredyn", "Faction_Mukag")).toEqual(
      ["solid", "solid", dashed, "solid", dashed, dashed, dotted, "solid"],
    );
    for (const [one, other] of [["Mukag", "UnitedEmpire"], ["Necrophage", "SandShaper"], ["AlternateNecrophage", "LastLord"], ["Necrophage", "Gone"], ["Gone", "AlternateNecrophage"]]) {
      expect(dashesOf(`Faction_${one}`, `Faction_${other}`)).toEqual(["solid", dashed]);
    }
    expect(dashesOf("Faction_SandShaper", "Faction_KinOfSheredyn", "Faction_LastLord", "Faction_Mukag")).toEqual(Array(4).fill("solid"));
  });

  it("have a dash each as long as there are some, and one again after that", () => {
    const six = dashesOf(...Array<string>(6).fill("Faction_Mukag"));
    expect(new Set(six).size).toBe(4);
    expect(six.slice(4)).toEqual(six.slice(0, 2));
  });
});

describe("who led", () => {
  const line = (name: string, ...values: (number | null)[]) => ({ id: name, name, color: "", points: values.map((y, index) => ({ x: index + 1, y })) });

  it("is whoever has the most at the end, since the turn on which it began, and who had it before", () => {
    expect(leadOf([line("A", 5, 1, 1, 7), line("B", 1, 5, 5, 6)])).toEqual({ name: "A", since: 4, before: "B" });
    expect(leadOf([line("A", 5, 6), line("B", 1, 5)])).toEqual({ name: "A", since: 1, before: undefined });
    // On turn 1 both had the same.
    expect(leadOf([line("A", 5, 6), line("B", 5, null)])).toEqual({ name: "A", since: 2, before: undefined });
  });

  it("is nobody when two have the same at the end, or when nobody has a number", () => {
    expect(leadOf([line("A", 1, 5), line("B", 4, 5)])).toBeUndefined();
    expect(leadOf([line("A", null)])).toBeUndefined();
    expect(leadOf([])).toBeUndefined();
  });
});
