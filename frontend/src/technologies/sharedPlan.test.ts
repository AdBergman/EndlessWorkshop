import { technologies as answer } from "@/game/answers/technologies";
import type { Technology } from "@/game/technologyTypes";
import { forFaction, ofGame } from "./sharedPlan";

const lantern = { key: "Faction_Lantern", name: "Lantern Guild" };
const reed = { key: "Faction_Reed", name: "Reed Folk" };

const soapOf = (faction: typeof reed): Technology => ({
  ...answer.technologies[0],
  ref: { kind: "technology", key: `${faction.key}_Soap`, name: "Soap" },
  onlyFor: [{ kind: "majorFaction", ...faction }],
  sources: [],
});
const factions = [lantern, reed];
const technologies = [...answer.technologies, soapOf(lantern), soapOf(reed)];
const lanternSoap = { key: "Faction_Lantern_Soap", name: "Soap" };
const reedSoap = { key: "Faction_Reed_Soap", name: "Soap" };

describe("a plan from outside", () => {
  it("takes for another faction what that has under the same name", () => {
    expect(forFaction([lanternSoap], reed, technologies).technologies).toEqual([reedSoap]);
  });

  it("takes the faction's own where an older game had one for all", () => {
    const { technologies: planned } = ofGame(`Tech_Lens ${reedSoap.key}`, lantern.key, { factions, technologies, dropped: {} });
    expect(planned).toEqual([{ key: "Tech_Lens", name: "Ground Lens" }, lanternSoap]);
  });

  it("knows the keys that are gone by their names, and what only others have today", () => {
    const dropped = { Tech_Soap: "Soap", Tech_Keystones: "Keystones" };
    const { technologies: planned } = ofGame("Tech_Soap Tech_Keystones constructor", lantern.key, { factions, technologies, dropped });
    expect(planned).toEqual([
      lanternSoap,
      { key: "Tech_Keystones", name: "Keystones" },
      { key: "constructor", name: "constructor" },
    ]);
    const owls = { key: "Faction_Owl", name: "Owl Court" };
    expect(ofGame("Tech_Soap", owls.key, { factions: [owls], technologies, dropped }).technologies).toEqual([lanternSoap]);
  });
});
