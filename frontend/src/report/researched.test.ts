import { technologies as answer } from "@/game/answers/technologies";
import type { Ref } from "@/game/types";
import type { EmpireName } from "./empires";
import { entriesOf } from "./researched";

const lantern: Ref = { kind: "majorFaction", key: "Faction_Lantern", name: "Lantern Guild" };
const owls: Ref = { kind: "majorFaction", key: "Faction_Owl", name: "Owl Court" };
const lanternSoap = {
  ...answer.technologies[0],
  ref: { kind: "technology" as const, key: "Faction_Lantern_Soap", name: "Soap" },
  onlyFor: [lantern],
};
const know = { technologies: [...answer.technologies, lanternSoap], dropped: { Tech_Soap: "Soap", Tech_Keystones: "Keystones" } };

/** What an empire of that faction has researched, by the names of today. */
const namesFor = (faction: Ref, ...keys: string[]) => {
  const names = new Map([[0, { faction } as EmpireName]]);
  const researched = keys.map((key) => ({ empire: 0, turn: 1, key, name: null }));
  return entriesOf(researched, names, know).map(({ title, technology }) => [title, technology?.ref.key]);
};

describe("what an empire has researched", () => {
  it("is the faction's own where an older game had one for all, also for whom has none of that name today", () => {
    expect(namesFor(lantern, "Tech_Soap")).toEqual([["Soap", "Faction_Lantern_Soap"]]);
    expect(namesFor(owls, "Tech_Soap")).toEqual([["Soap", "Faction_Lantern_Soap"]]);
  });

  it("keeps the name of one that is gone, and the key where nobody knows a name", () => {
    expect(namesFor(lantern, "Tech_Keystones", "constructor")).toEqual([
      ["Keystones", undefined],
      ["constructor", undefined],
    ]);
  });
});
