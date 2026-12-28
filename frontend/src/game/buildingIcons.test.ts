import { readdirSync } from "node:fs";
import { allBuildingIcons, buildingIcon } from "./buildingIcons";

it("has a file for every picture of a building", () => {
  // As they are written: this name with another capital is another file on the server, but not on every computer.
  const files = new Set(readdirSync("public/svg", { recursive: true }).map((file) => `/svg/${`${file}`.replaceAll("\\", "/")}`));
  expect(allBuildingIcons.filter((icon) => !files.has(icon))).toEqual([]);
});

it("has nothing in place of a picture that the game does not have", () => {
  expect(buildingIcon({ key: "DistrictImprovement_Extractor_07" })).toBeUndefined();
});
