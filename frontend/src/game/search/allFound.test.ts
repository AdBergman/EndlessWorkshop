import type { Hit, Kind, Ref } from "@/game/types";
import { allFound } from "./allFound";

const reeds: Ref = { kind: "majorFaction", key: "Faction_Reed", name: "Reed Folk" };
const lanterns: Ref = { kind: "majorFaction", key: "Faction_Lantern", name: "Lantern Guild" };

const addressOf = (kind: Kind, more: Partial<Hit> = {}, mine: Ref | undefined = reeds) =>
  allFound({ q: "x", all: 1, kinds: [], hits: [{ ref: { kind, key: "X", name: "X" }, ...more }] }, mine).rows[0].address;

describe("where a hit opens for a reader who plays a faction", () => {
  it.each<[string, Kind, Partial<Hit>, string]>([
    ["a technology for all", "technology", {}, "/tech?open=X&faction=Faction_Reed"],
    ["one for several", "technology", { onlyFor: [lanterns, reeds] }, "/tech?open=X&faction=Faction_Reed"],
    ["an improvement of the faction", "improvement", { faction: reeds, onlyFor: [reeds] }, "/cities?open=X&faction=Faction_Reed"],
    ["a District for all", "district", {}, "/cities?open=X&faction=Faction_Reed"],
    ["a resource", "resource", {}, "/cities?open=X&faction=Faction_Reed"],
    ["a unit of the faction", "unit", { faction: reeds }, "/units?open=X&faction=Faction_Reed"],
    ["a hero, whoever has it", "hero", { faction: lanterns }, "/heroes?open=X&faction=Faction_Reed"],
    ["an item", "equipment", {}, "/heroes?view=equipment&open=X&faction=Faction_Reed"],
  ])("with that faction: %s", (_, kind, more, address) => {
    expect(addressOf(kind, more)).toBe(address);
  });

  it.each<[string, Kind, Partial<Hit>, string]>([
    ["a technology of another faction", "technology", { faction: lanterns, onlyFor: [lanterns] }, "/tech?open=X"],
    ["a District of another faction", "district", { faction: lanterns, onlyFor: [lanterns] }, "/cities?open=X"],
    ["a unit of another faction", "unit", { faction: lanterns }, "/units?open=X"],
    ["a unit of nobody", "unit", {}, "/units?open=X"],
    // The page shows it in the tree that it stands in.
    ["a skill", "heroSkill", { faction: reeds }, "/heroes?open=X"],
    ["what has no list for a faction", "trait", { faction: reeds }, "/codex?view=entry&entry=X"],
  ])("as for everybody: %s", (_, kind, more, address) => {
    expect(addressOf(kind, more)).toBe(address);
  });

  it("is the same for everybody while no faction is chosen", () => {
    const hits: Hit[] = [{ ref: { kind: "technology", key: "X", name: "X" } }, { ref: { kind: "hero", key: "Y", name: "Y" } }];
    expect(allFound({ q: "x", all: 2, kinds: [], hits }).rows.map(({ address }) => address)).toEqual(["/tech?open=X", "/heroes?open=Y"]);
  });

  it("asks a page of the site for the faction where it shows what the faction can have", () => {
    const pages = (q: string, mine?: Ref) => allFound({ q, all: 0, kinds: [], hits: [] }, mine).rows.map(({ address }) => address);
    expect(pages("approval", reeds)).toEqual(["/cities?view=approval&faction=Faction_Reed"]);
    expect(pages("approval")).toEqual(["/cities?view=approval"]);
    expect(pages("winning", reeds)).toEqual(["/codex?view=winning"]);
    expect(pages("mods", reeds)).toEqual(["/mods"]);
  });
});
