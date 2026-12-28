import { technologies as backendAnswer } from "@/game/answers/technologies";
import type { Technology } from "@/game/technologyTypes";
import type { Ref } from "@/game/types";
import { factionsOf, forWhom, inPageOrder, matching, startingOf, usualPrice } from "./technologyList";

const all = inPageOrder(backendAnswer.technologies);
const named = (name: string) => all.find((technology) => technology.ref.name === name)!;
const names = (technologies: Technology[]) => technologies.map((technology) => technology.ref.name);
const [lantern, reed] = factionsOf(all);
const search = (q: string, faction?: Ref) => matching(all, { q, field: "", faction });

describe("the list of technologies", () => {
  it("goes through the Eras, and ends with what quests give", () => {
    expect(names(all)).toEqual(["Rope", "Ground Lens", "Twin Mirror", "Endless Wick", "Talking to Owls"]);
  });

  it("knows the factions, and what each begins with", () => {
    expect([lantern.name, reed.name]).toEqual(["Lantern Guild", "Reed Folk"]);
    expect(names(startingOf(all, reed))).toEqual(["Rope"]);
    const rope = { ...named("Rope"), sources: [{ way: "trait" as const, sometimes: false, onlyFor: [lantern] }] };
    expect(startingOf([rope], reed)).toEqual([]);
  });

  it("says for whom a technology is in as few names as it can", () => {
    const four = ["Ants", "Bees", "Cats", "Dogs"].map((name): Ref => ({ kind: "majorFaction", key: name, name }));
    const words = (onlyFor: Ref[]) => forWhom({ ...named("Rope"), onlyFor }, four);
    expect([words([]), words(four.slice(0, 2)), words(four.slice(0, 3))]).toEqual(["All", "Ants, Bees", "All but Dogs"]);
  });

  it("takes the price that most of an Era have for the price of the Era", () => {
    const priced = [58, 44, 44].map((lowestPrice) => ({ ...named("Ground Lens"), lowestPrice }));
    expect(usualPrice(priced, 2)).toBe(44);
    expect(usualPrice([], 2)).toBeUndefined();
  });
});

describe("the search", () => {
  it("finds a technology by its name, by what it opens, and by one of its lines", () => {
    expect(names(search("lens ground").technologies)).toEqual(["Ground Lens"]);
    expect(names(search("soup").technologies)).toEqual(["Rope"]);
    expect(names(search("silver snuffer").technologies)).toEqual(["Twin Mirror"]);
    expect(names(search("light lamp").technologies)).toEqual(["Ground Lens"]);
    // These two words stand in two lines, and no line says both.
    expect(names(search("strangers light").technologies)).toEqual([]);
  });

  it("takes a comma for or", () => {
    expect(names(search("mirror, soup").technologies)).toEqual(["Rope", "Twin Mirror"]);
    expect(names(search(" , ").technologies)).toHaveLength(5);
  });

  it("looks among the other factions for what a faction does not have, and says so", () => {
    const { technologies, fromOthers, moreOfOthers } = search("soup, mirror", reed);
    expect(names(technologies)).toEqual(["Rope", "Twin Mirror"]);
    expect([fromOthers, moreOfOthers]).toEqual([["mirror"], 0]);
  });

  it("counts what else the other factions have", () => {
    const { technologies, fromOthers, moreOfOthers } = search("lamp", reed);
    expect(names(technologies)).toEqual(["Rope"]);
    expect([fromOthers, moreOfOthers]).toEqual([[], 2]);
  });
});
