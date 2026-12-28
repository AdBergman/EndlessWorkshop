import { existsSync } from "node:fs";
import { allAbilityIcons } from "./abilityIcons";

it("has a file for every picture of an ability", () => {
  expect(allAbilityIcons.filter((icon) => !existsSync(`public${icon}`))).toEqual([]);
});
