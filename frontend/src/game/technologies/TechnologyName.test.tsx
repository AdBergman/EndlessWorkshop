import { readdirSync } from "node:fs";
import { render } from "@testing-library/react";
import { technologies } from "@/game/answers/technologies";
import type { Technology } from "@/game/technologyTypes";
import { allSigns, pictured } from "./pictures";
import { TechnologyName } from "./TechnologyName";

const [any] = technologies.technologies;
const pictureBefore = (key: string, changes: Partial<Technology> = {}) => {
  const technology: Technology = { ...any, ref: { ...any.ref, key }, onlyFor: [], ...changes };
  return render(<TechnologyName technology={technology} dot onOpen={() => {}} />).container.querySelector("img")?.getAttribute("src");
};

describe("the picture of a technology", () => {
  it("is there for each that is said to have one, and no file is left over", () => {
    const files = readdirSync("public/graphics/technologies").map((file) => file.replace(/\.webp$/, ""));
    expect([...pictured].sort()).toEqual(files.sort());
  });

  it("stands before the name, and in its place the sign of the field where the site has none", () => {
    expect(pictureBefore("Technology_Trading_00", { field: "Economy" })).toBe("/graphics/technologies/Technology_Trading_00.webp");
    expect(pictureBefore("Technology_Of_The_Next_Version", { field: "Economy" })).toBe("/svg/technologies/Pillar_Development.svg");
  });

  it("is nothing for a field that the site does not know", () => {
    expect(pictureBefore("Technology_Of_The_Next_Version", { field: "Cooking" })).toBeUndefined();
  });

  it("has a file for the sign of every field", () => {
    // As they are written: this name with another capital is another file on the server, but not on every computer.
    const files = new Set(readdirSync("public/svg", { recursive: true }).map((file) => `/svg/${`${file}`.replaceAll("\\", "/")}`));
    expect(allSigns.filter((sign) => !files.has(sign))).toEqual([]);
  });
});
