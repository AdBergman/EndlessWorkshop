import { existsSync } from "node:fs";
import { abilityIcon, allAbilityIcons } from "./abilityIcons";

it("has a file for every picture of an ability", () => {
  expect(allAbilityIcons.filter((icon) => !existsSync(`public${icon}`))).toEqual([]);
});

it.each([
  ["Flying", "Flying"],
  ["Hero", "Heroes"],
  ["Infantry", "Infantry"],
  ["Juggernaught", "Juggernaught"],
  ["Ranged", "Ranged"],
])("has the picture of what is efficient against %s", (unitClass, file) => {
  expect(abilityIcon(`UnitAbility_Class_BonusVs${unitClass}`)).toBe(`/svg/battle-abilities/UI_UnitAbility_Class_BonusVs${file}.svg`);
});
