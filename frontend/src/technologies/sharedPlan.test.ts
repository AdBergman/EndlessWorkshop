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
const technologies = [...answer.technologies, soapOf(lantern), soapOf(reed)];
const lanternSoap = { key: "Faction_Lantern_Soap", name: "Soap" };
const reedSoap = { key: "Faction_Reed_Soap", name: "Soap" };

describe("a plan from outside", () => {
  it("takes for another faction what that has under the same name", () => {
    expect(forFaction([lanternSoap], reed, technologies).technologies).toEqual([reedSoap]);
  });

  it("takes the faction's own where an older game had one for all", () => {
    const { technologies: planned } = ofGame(`Tech_Lens ${reedSoap.key}`, lantern.key, [lantern, reed], technologies);
    expect(planned).toEqual([{ key: "Tech_Lens", name: "Ground Lens" }, lanternSoap]);
  });
});
