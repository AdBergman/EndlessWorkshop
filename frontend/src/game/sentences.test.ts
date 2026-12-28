import { search, sentencesOf, type Searchable } from "./sentences";
import type { EffectLine, Ref } from "./types";

const line = (text: string, under?: true): EffectLine => ({ text: [{ text }], under });
const ability = (name: string, ...effects: EffectLine[]) => ({ ref: { kind: "ability", key: name, name } satisfies Ref, effects });

const bow = ability("Bow", line("When attacking a Flying Unit:"), line("Adds 10% Damage", true), line("When adjacent:"), line("Loses 30%", true));
const net = ability("Net", line("When attacking:"), line("Slows a Flying Unit", true));
const charge = ability("Charge", line("When attacking a Swarm:"), line("Adds 30% Damage", true), line("Ignores Flying Units"));

interface Creature extends Searchable {
  name: string;
  home: string;
}
const creature = (name: string, home: string, ...does: Searchable["does"]): Creature => ({
  name,
  home,
  who: [name, home],
  names: [name, home, ...does.map(({ ref }) => ref.name)],
  does,
});
const creatures = [
  creature("Hunter", "Reeds", bow),
  creature("Trapper", "Reeds", bow, net),
  creature("Rider", "Hills", charge),
  creature("Trapper", "Hills", net),
];

function find(question: string, home?: string) {
  const { found, foundIn, ...rest } = search(question, creatures, (one) => !home || one.home === home, (one) => one);
  return {
    ...rest,
    found: found.map((one) => `${one.name} ${one.home}`),
    foundIn: foundIn.map(({ ref, count }) => `${ref.name} ${count}`),
  };
}

describe("a search", () => {
  it("finds everything inside the filters while nothing is asked", () => {
    expect(find(" , ", "Reeds")).toEqual({ found: ["Hunter Reeds", "Trapper Reeds"], foundIn: [], onlyOutside: [], notFound: [], more: 0 });
  });

  it("names a part that finds nothing while others do", () => {
    expect(find("zzz, rider").notFound).toEqual(["zzz"]);
    // Outside the filters it is found.
    expect(find("rider, hunter", "Reeds").notFound).toEqual([]);
    expect(find("zzz, xxx").notFound).toEqual([]);
  });

  it("finds all words in the names, also when different names have them", () => {
    expect(find("TRAP hills").found).toEqual(["Trapper Hills"]);
    expect(find("hunter bow").foundIn).toEqual([]);
  });

  it("takes the apostrophe of a phone for the one of the game", () => {
    const vow = [creature("Lords' Vow", "Hills", ability("Oath", line("Raises the Matriarch’s favour")))];
    const count = (question: string) => search(question, vow, () => true, (one) => one).found.length;
    expect(["lords’ vow", "lords' vow", "matriarch's favour"].map(count)).toEqual([1, 1, 1]);
  });

  it("finds what a page prints, with a real minus and a colon", () => {
    const smith = [creature("Smith", "Hills", ability("Forge", line("-5 Dust on Haven"), line("+2 Industry on Hills")))];
    const count = (question: string) => search(question, smith, () => true, (one) => one).found.length;
    expect(["dus", "-5 dust", "−5 dust", "Haven: −5", "haven"].map(count)).toEqual([1, 1, 1, 1, 1]);
  });

  it("looks inside words only when no word begins like it, inside the filters or outside", () => {
    const works = [creature("Mint", "Hills", ability("Tax", line("+2 Dust"))), creature("Forge", "Reeds", ability("Smoke", line("+2 Industry")))];
    const found = (question: string, home: string) =>
      search(question, works, (one) => one.home === home, (one) => one).found.map(({ name }) => name);
    expect(found("dust", "Reeds")).toEqual(["Mint"]);
    expect(found("ust", "Reeds")).toEqual(["Forge"]);
    // Each part by itself.
    expect(found("dust, moke", "Reeds")).toEqual(["Mint", "Forge"]);
  });

  it("finds four letters inside a word of its own name, but not of what it only leads to", () => {
    const herd = [creature("Great Sandswarm", "Hills"), creature("Beetle", "Swarm Hills"), creature("Rider", "Reeds", ability("Sandswarm Call"))];
    const found = (question: string) => search(question, herd, () => true, (one) => one).found.map(({ name }) => name);
    expect(found("swarm")).toEqual(["Great Sandswarm", "Beetle"]);
    expect(found("great swarm")).toEqual(["Great Sandswarm"]);
    // Three letters are in the middle of too many names.
    expect(found("swa")).toEqual(["Beetle"]);
  });

  it("finds all words in one sentence, a condition with the lines under it", () => {
    // The rider attacks a swarm in one sentence, and flying units are in another.
    expect(find("attacking flying")).toMatchObject({ found: ["Hunter Reeds", "Trapper Reeds", "Trapper Hills"], foundIn: ["Bow 2", "Net 2"] });
    expect(sentencesOf(charge.effects)).toEqual([charge.effects.slice(0, 2), charge.effects.slice(2)]);
  });

  it("shows the sentence that says it, and no other", () => {
    const { foundIn } = search("flying damage", creatures, () => true, (one) => one);
    expect(foundIn).toEqual([{ ref: bow.ref, lines: bow.effects.slice(0, 2), count: 2 }]);
  });

  it.each(["against flying", "vs flying", "Against  FLYING "])("knows what the game says for %s", (question) => {
    expect(find(question).found).toHaveLength(3);
  });

  it("takes who it is beside what it does", () => {
    expect(find("hills against flying").found).toEqual(["Trapper Hills"]);
    // The name of an ability is not part of its sentence.
    expect(find("net loses").found).toEqual([]);
  });

  it("takes a comma for or, and counts a thing once", () => {
    expect(find("hunter, rider,").found).toEqual(["Hunter Reeds", "Rider Hills"]);
    expect(find("attacking flying, slows")).toMatchObject({ foundIn: ["Bow 2", "Net 2"] });
  });

  it("looks outside the filters for each part that finds nothing inside", () => {
    expect(find("hunter, rider", "Hills")).toMatchObject({ found: ["Hunter Reeds", "Rider Hills"], onlyOutside: ["hunter"], more: 0 });
    expect(find("bow", "Hills")).toMatchObject({ found: ["Hunter Reeds", "Trapper Reeds"], onlyOutside: ["bow"], more: 0 });
  });

  it("says how many more are outside when some are inside", () => {
    expect(find("against flying", "Hills")).toEqual({ found: ["Trapper Hills"], foundIn: ["Net 1"], onlyOutside: [], notFound: [], more: 2 });
    // What is nowhere is not said to be outside.
    expect(find("whale, rider", "Reeds")).toMatchObject({ found: ["Rider Hills"], onlyOutside: ["rider"], notFound: ["whale"] });
  });
});
