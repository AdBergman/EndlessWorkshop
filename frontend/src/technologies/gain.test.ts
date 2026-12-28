import { units } from "@/game/answers/units";
import { gainInWords } from "./gain";

const spark = units.units.find((unit) => unit.ref.name === "Spark")!;
const combat = { health: 300, damageMin: 45, damageMax: 65, defense: 10, criticalChance: 0.1, movement: 3 };

describe("what a unit gains", () => {
  it("names only what changes, for better or worse", () => {
    const before = { ...spark, combat, range: 3 };
    const after = { ...spark, combat: { ...combat, health: 350, damageMax: 70, criticalChance: 0.2, movement: 2 }, range: 4 };
    expect(gainInWords(after, before)).toBe("+50 Health, +5 maximum Damage, +10% Critical, −1 Move, +1 Range");
  });

  it("says what the Upkeep becomes, where that is known and not the same", () => {
    const upkeep = (now: number | null, then: number | null) => gainInWords({ ...spark, upkeep: now }, { ...spark, upkeep: then });
    expect(upkeep(8, 5)).toBe("Upkeep 8 Dust instead of 5");
    expect([upkeep(5, 5), upkeep(8, null), upkeep(null, 5)]).toEqual(["", "", ""]);
  });

  it("says nothing about a fight that is not known", () => {
    expect(gainInWords({ ...spark, combat: null, range: 2 }, { ...spark, combat, range: 1 })).toBe("+1 Range");
  });
});
