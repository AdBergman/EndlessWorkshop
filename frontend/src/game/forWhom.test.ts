import { forWhom, whoHas } from "./forWhom";
import type { Ref } from "./types";

const four = ["Ants", "Bees", "Cats", "Dogs"].map((name): Ref => ({ kind: "majorFaction", key: name, name }));

describe("whom something is for", () => {
  it.each([
    ["all of them", [], undefined, ""],
    ["one", four.slice(0, 1), "only for the Ants", "Ants"],
    ["half of them", four.slice(0, 2), "only for the Ants and the Bees", "Ants, Bees"],
    ["all of them by name", four, undefined, "Ants, Bees, Cats, Dogs"],
    ["most of them", four.slice(0, 3), "not for the Dogs", "All but the Dogs"],
  ])("is said in as few names as possible for %s", (_, onlyFor, whom, who) => {
    expect([forWhom(onlyFor, four), whoHas(onlyFor, four)]).toEqual([whom, who]);
  });

  it("names those who have it while nobody knows the others", () => {
    expect(forWhom(four.slice(0, 3), undefined)).toBe("only for the Ants, the Bees and the Cats");
  });
});
