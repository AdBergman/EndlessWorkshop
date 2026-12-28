import { technologies as backendAnswer } from "@/game/answers/technologies";
import { startingOf } from "@/game/plan/plan";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction, Ref } from "@/game/types";
import { factionsOf, findTechnologies, forWhom, inPageOrder, usualPrice } from "./technologyList";

const all = inPageOrder(backendAnswer.technologies);
const named = (name: string) => all.find((technology) => technology.ref.name === name)!;
const names = (technologies: Technology[]) => technologies.map((technology) => technology.ref.name);
const [lantern, reed] = factionsOf(all);
const search = (q: string, faction?: MajorFaction) => findTechnologies(all, { q, field: "", faction });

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
    expect(names(search("lens ground").found)).toEqual(["Ground Lens"]);
    expect(names(search("soup").found)).toEqual(["Rope"]);
    expect(names(search("silver snuffer").found)).toEqual(["Twin Mirror"]);
    expect(names(search("light lamp").found)).toEqual(["Ground Lens"]);
    // These two words stand in two lines, and no line says both.
    expect(names(search("strangers light").found)).toEqual([]);
  });

  it("looks among the other factions for what a faction does not have, and in no other field", () => {
    expect(search("soup, mirror", reed)).toMatchObject({ found: [named("Rope"), named("Twin Mirror")], onlyOutside: ["mirror"], more: 0 });
    expect(search("lamp", reed)).toMatchObject({ found: [named("Rope")], onlyOutside: [], more: 2 });
    expect(findTechnologies(all, { q: "mirror", field: named("Rope").field, faction: reed }).found).toEqual([]);
  });

  it("can leave only what no other faction has", () => {
    expect(names(findTechnologies(all, { q: "", field: "", faction: reed, isOwn: true }).found)).toEqual(["Endless Wick"]);
  });
});
