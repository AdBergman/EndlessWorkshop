import { readdirSync } from "node:fs";
import { allOrderIcons } from "./unlockIcon";

it("has a file for the picture of every order", () => {
  // As they are written: this name with another capital is another file on the server, but not on every computer.
  const files = new Set(readdirSync("public/svg", { recursive: true }).map((file) => `/svg/${`${file}`.replaceAll("\\", "/")}`));
  expect(allOrderIcons.filter((icon) => !files.has(icon))).toEqual([]);
});
