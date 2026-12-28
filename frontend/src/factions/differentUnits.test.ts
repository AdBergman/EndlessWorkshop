import type { UnitRow } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { differentUnits } from "./differentUnits";

const ref = (name: string): Ref => ({ kind: "unit", key: name, name });
const unit = (name: string, more: Partial<UnitRow> = {}): UnitRow => ({
  ref: ref(name), unitClass: ref("Bird"), tier: 1, health: 100, era: 2, fromTheStart: false, ...more,
});

describe("differentUnits", () => {
  it("says of each unit only what differs, and counts it", () => {
    const here = [unit("Heron"), unit("Crane", { health: 90 }), unit("Stork", { era: 4, evolvesFrom: ref("Heron") }), unit("Gull", { fromTheStart: true })];
    const there = [unit("Heron"), unit("Crane", { health: 120 }), unit("Stork", { era: undefined }), unit("Gull", { health: null })];
    const { units, sentence } = differentUnits(here, there);
    expect(units).toEqual([
      { name: "Crane", here: "90 Health", there: "120 Health" },
      { name: "Stork", here: "Era\u00a04, from the Heron", there: "no fixed Era, you recruit it" },
      { name: "Gull", here: "100 Health, from the start", there: "Health not known, Era\u00a02" },
    ]);
    // Whether the Gull has more is not known.
    expect(sentence).toBe("1 has less Health, 2 come earlier, 1 comes about in another way");
  });

  it("names those that only one of the two has", () => {
    const { units, onlyHere, onlyThere } = differentUnits([unit("Heron"), unit("Crane")], [unit("Heron"), unit("Larva")]);
    expect([units, onlyHere, onlyThere]).toEqual([[], ["Crane"], ["Larva"]]);
  });
});
