import { fromWhat } from "./statusWords";

it("names what brings a status when it is a single one, and counts the others", () => {
  expect(fromWhat([{ kind: "narrativeEvent", count: 14 }, { kind: "quest", count: 1, name: "A Lost Slipper" }])).toBe(
    "From 14 Events and the Quest A Lost Slipper",
  );
});
