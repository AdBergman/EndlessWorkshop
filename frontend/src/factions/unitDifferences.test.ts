import type { UnitDifference } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { differencesInWords, numbersInWords } from "./unitDifferences";

const unit = (name: string): Ref => ({ kind: "unit", key: name, name });

describe("the units of a version", () => {
  const heron: UnitDifference = {
    unit: unit("Heron"), step: { here: 0, there: 2 }, health: { here: 90, there: 120 }, damage: { here: { min: 5, max: 9 }, there: null },
    criticalChance: { here: 0, there: 0.125 },
  };
  const crane: UnitDifference = { unit: unit("Crane"), health: { here: 150, there: 120 }, comes: { here: { fromTheStart: false }, there: { fromTheStart: false, era: 4 } } };
  const stork: UnitDifference = { unit: unit("Stork"), health: { here: 80, there: null }, step: { here: 1, there: 2 }, abilities: { here: [], there: [unit("Hum")] } };

  it("are counted by what differs, the most frequent first", () => {
    expect(differencesInWords([heron, crane, stork])).toBe(
      "1 has less Health, 1 more, 1 has a Health that is not known, 1 comes later, also another step (2), Damage (1), Critical (1) and ability (1)",
    );
    expect(differencesInWords([crane])).toBe("1 has more Health, 1 comes later");
    expect(differencesInWords([{ unit: unit("Gull"), range: { here: 1, there: 2 } }])).toBe("another Range (1)");
  });

  it("say only the numbers that differ", () => {
    expect(numbersInWords(heron, "here")).toEqual(["Base", "90 Health", "5–9 Damage", "0% Critical"]);
    expect(numbersInWords(heron, "there")).toEqual(["Specialization 2", "120 Health", "Damage not known", "12.5% Critical"]);
  });
});
