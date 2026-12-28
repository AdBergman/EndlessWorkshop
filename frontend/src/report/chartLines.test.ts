import { linesOfAll } from "./chartLines";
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
