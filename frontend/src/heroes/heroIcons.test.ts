import { existsSync } from "node:fs";
import { allHeroIcons, itemAbilityIcon, skillIcon } from "./heroIcons";

it("has a file for every picture, and none for what the game has no picture of", () => {
  expect(allHeroIcons.filter((icon) => !existsSync(`public${icon}`))).toEqual([]);
  expect([skillIcon("HeroSkill_SandShaper01"), itemAbilityIcon("UnitAbility_Hero_Equipment_Consumable01")]).toEqual([undefined, undefined]);
});
