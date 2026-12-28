import { sourceInWords, sourcesOf } from "./sources";
import type { Source } from "./types";

const by = (way: Source["way"], more: Partial<Source> = {}): Source => ({ way, sometimes: false, onlyFor: [], ...more });
const ways = (sources: Source[], fromTheStart?: boolean) => sourcesOf({ sources, fromTheStart }).map((source) => source.way);

describe("the ways to get a thing", () => {
  it("begins with the first army, then what always works, and ends with what needs luck or a quest", () => {
    const sources = [by("quest"), by("event"), by("ability"), by("technology"), by("startingArmy"), by("evolution")];
    expect(ways(sources, true)).toEqual(["startingArmy", "technology", "ability", "quest", "event"]);
    expect(ways([by("worldHero"), by("population")], false)).toEqual(["population", "worldHero"]);
    expect(ways([by("trait", { sometimes: true }), by("gauge")])).toEqual(["gauge", "trait"]);
  });

  it("begins with what fits its Era when only the first army has it earlier", () => {
    expect(ways([by("startingArmy"), by("eraEffect", { opens: "build" })], false)).toEqual(["eraEffect", "startingArmy"]);
  });

  it("names a gauge and a technology, and says of the others what they are", () => {
    expect(sourceInWords(by("gauge", { name: "Warmth of the Hearth", step: 3 }))).toBe("Warmth of the Hearth, step 3");
    expect(sourceInWords(by("technology", { from: { kind: "technology", key: "Tech_Lens", name: "Ground Lens" } }))).toBe("Ground Lens");
    expect(sourceInWords(by("quest", { from: { kind: "quest", key: "Quest_A", name: "A Long Way" } }))).toBe("Quest");
    expect(sourceInWords(by("population", { step: 1 }))).toBe("Population");
  });
});
