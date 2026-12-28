import { titleOf, titleOfRow } from "./titles";

const reed = { kind: "majorFaction", key: "Faction_Reed", name: "Reed Folk" } as const;
const lamp = { ref: { kind: "technology", key: "Tech_Lamp", name: "Lamp" }, onlyFor: [reed], era: 3 } as const;

/** The pages of the encyclopedia have the same: EncyclopediaTest.java. */
describe("the title of one thing", () => {
  it("has the name first, then whose it is and what", () => {
    expect(titleOf({ ref: { kind: "unit", key: "Unit_Heron", name: "Heron" }, faction: reed })).toBe("Heron · Reed Folk Unit | Endless Legend 2");
    expect(titleOf({ ref: { kind: "resource", key: "Moss", name: "Moss" } })).toBe("Moss · Resource | Endless Legend 2");
    expect(titleOf({ ref: { kind: "heroSkill", key: "Skill_Row", name: "Row" } })).toBe("Row · Hero Skill | Endless Legend 2");
    expect(titleOf({ ref: { kind: "term", key: "Dust", name: "Dust" } })).toBe("Dust explained | Endless Legend 2");
  });

  it("says whose a technology is only where another one has its name", () => {
    const row = { ...lamp, onlyFor: [reed] };
    const other = { ref: { ...lamp.ref, key: "Tech_Lamp_2" }, onlyFor: [], era: 3 };
    expect(titleOfRow(row, [row])).toBe("Lamp · Technology, Era 3 | Endless Legend 2");
    expect(titleOfRow(row, [row, other])).toBe("Lamp · Reed Folk Technology, Era 3 | Endless Legend 2");
    expect(titleOfRow(other, [row, other])).toBe("Lamp · Technology, Era 3 | Endless Legend 2");
  });

  it("leaves the kind of a status out where a phone would cut it", () => {
    const name = "Slowed by the heavy rain of the Moon";
    expect(titleOf({ ref: { kind: "status", key: "Slowed", name } })).toBe(`${name} | Endless Legend 2`);
  });
});
