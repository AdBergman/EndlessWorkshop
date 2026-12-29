import type { MyGame } from "@/game/myGame";
import type { Technology } from "@/game/technologyTypes";
import type { Ref } from "@/game/types";
import {
  beforeTheirEra,
  cheapestOrder,
  eraAt,
  erasOf,
  knownIn,
  nextEra,
  opensEras,
  priceAt,
  putBefore,
  rulesOf,
  sortedByEra,
  stepsOf,
  totalOf,
  whatToAdd,
  workOut,
} from "./plan";
import { repairInWords, totalInWords } from "./planWords";

const refOf = (name: string, kind: Ref["kind"] = "technology"): Ref => ({ kind, key: `Key_${name}`, name });
const [moles, herons] = [refOf("Moles", "majorFaction"), refOf("Herons", "majorFaction")];

const lists = [
  [5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  [20, 22, 25, 30, 36, 43, 51, 60, 70, 81],
  [50, 60, 72, 86, 103, 124, 149, 179, 215, 258],
];

/** A technology of an Era, which has the price list and the lowest price of that Era. */
const inEra = (era: 1 | 2 | 3, name: string, more: Partial<Technology> = {}): Technology => ({
  ref: refOf(name),
  era,
  field: "Digging",
  onlyFor: [],
  priceList: era - 1,
  lowestPrice: [6, 30, 124][era - 1],
  unlocks: [],
  gives: [],
  makesResearchCheaper: [],
  effects: [],
  requires: [],
  excludes: [],
  sources: [],
  ...more,
});

const all = [
  inEra(1, "Shovel", { sources: [{ way: "trait", sometimes: false, onlyFor: [] }] }),
  inEra(1, "Bucket"),
  inEra(1, "Rope"),
  inEra(1, "Ladder"),
  inEra(2, "Lamp"),
  inEra(2, "Cart", { requires: [refOf("Shovel")] }),
  inEra(2, "Rails", { excludes: [refOf("Canal")] }),
  inEra(2, "Canal", { excludes: [refOf("Rails")] }),
  inEra(3, "Engine", { requires: [refOf("Cart")] }),
  inEra(3, "Wings", { onlyFor: [herons] }),
  inEra(1, "Riddle", { era: undefined, priceList: undefined, lowestPrice: undefined }),
];
const eras = [
  { era: 2, technologies: 3, brings: [] },
  { era: 3, technologies: 5, brings: [] },
];
/** The Moles begin with the Shovel. */
const rules = rulesOf({ technologies: all, priceLists: lists, eras }, moles);

const plan = (...names: string[]) => names.map((name) => refOf(name));
const namesOf = (planned: { name: string }[]) => planned.map(({ name }) => name);
const stepOf = (name: string, ...names: string[]) => stepsOf(plan(...names), rules).find((step) => step.planned.name === name)!;
const scienceOf = (...names: string[]) => totalOf(stepsOf(plan(...names), rules)).science;

describe("the price at a place", () => {
  it("rises with each technology, and the starting ones count", () => {
    expect(stepsOf(plan("Bucket", "Rope", "Ladder"), rules).map(({ place, price, sum }) => [place, price, sum])).toEqual([
      [1, 6, 6],
      [2, 7, 13],
      [3, 8, 21],
    ]);
  });

  it("is never below the price at which the Era of the technology opens", () => {
    expect(stepOf("Engine", "Engine").price).toBe(124);
    expect(priceAt(inEra(3, "Engine"), 6, lists)).toBe(149);
  });

  it("counts the technologies that are missing before it, and those of its Era that come first", () => {
    // By hand, with the prices of Era 2 from the ninth technology on: 245 + 291 + 340 = 876. Nobody gets the three for 3 x 245.
    const prices = [38, 46, 60, 79, 103, 132, 166, 203, 245, 291, 340, 393, 449];
    const three = ["Pump", "Drain", "Sieve"].map((name) => inEra(2, name, { priceList: 0, lowestPrice: 245 }));
    const some = [inEra(1, "Shovel", { sources: all[0].sources }), inEra(1, "Spade", { sources: all[0].sources }), ...three];
    const from = rulesOf({ technologies: some, priceLists: [prices], eras: [{ era: 2, technologies: 8, brings: [] }] }, moles);
    const { steps, total } = workOut(plan("Pump", "Drain", "Sieve"), from);
    expect(steps.map(({ price, sum }) => [price, sum])).toEqual([[245, 245], [291, 536], [340, 876]]);
    expect(totalInWords(total)).toBe("at least 876 Science, 6 more technologies needed for Era 2");
  });

  it("counts them for everything after it, and more of them when a later Era comes too early as well", () => {
    const pricesOf = (...names: string[]) => stepsOf(plan(...names), rules).map(({ price }) => price);
    // Two are missing before the Lamp, so the Bucket comes after four. The Engine misses a third one.
    expect(pricesOf("Lamp", "Bucket")).toEqual([30, 9]);
    expect(pricesOf("Lamp", "Engine", "Rope")).toEqual([30, 124, 11]);
  });

  it("goes back to the place itself where no price list goes as far as what is missing", () => {
    const far = { ...rules, priceLists: lists.map((list) => list.slice(0, 6)) };
    expect(stepsOf(plan("Engine", "Bucket", "Rope"), far).map(({ price }) => price)).toEqual([124, 7, 8]);
  });

  it("misses nothing in an order that was played", () => {
    const { steps, total } = workOut(plan("Lamp", "Bucket"), { ...rules, isPlayed: true });
    expect([steps.map(({ price }) => price), total.short]).toEqual([[30, 7], undefined]);
  });

  it("is not known when the game file does not say it, and the total says so", () => {
    expect(priceAt(inEra(1, "Rope", { priceList: undefined }), 1, lists)).toBeUndefined();
    expect(priceAt(inEra(1, "Rope"), 99, lists)).toBeUndefined();
    const unknown = rulesOf({ technologies: [inEra(1, "Rope", { priceList: undefined })], priceLists: lists, eras }, moles);
    expect(totalOf(stepsOf(plan("Rope"), unknown))).toMatchObject({ technologies: 1, science: 0, withoutPrice: 1 });
  });
});

describe("the Eras of a plan", () => {
  it("open when there are enough technologies", () => {
    expect([1, 2, 3, 4, 5, 9].map((has) => eraAt(has, eras))).toEqual([1, 1, 2, 2, 3, 3]);
    expect(stepsOf(plan("Bucket", "Rope", "Ladder", "Lamp", "Cart"), rules).map((step) => step.openEra)).toEqual([1, 1, 2, 2, 3]);
  });

  it("say how many technologies are missing for the next one", () => {
    expect(nextEra(1, eras)).toEqual({ era: 2, missing: 2 });
    expect(nextEra(3, eras)).toEqual({ era: 3, missing: 2 });
    expect(nextEra(5, eras)).toBeUndefined();
  });
});

describe("what is wrong in a plan", () => {
  it("names what a technology needs, and an Era that is not open, and still counts it", () => {
    const step = stepOf("Engine", "Bucket", "Engine", "Cart");
    expect(step.warnings).toEqual([
      { kind: "needs", other: refOf("Cart"), isLater: true },
      { kind: "early", era: 3, opensAt: 5, has: 2 },
    ]);
    expect(step.place).toBe(2);
    expect(stepOf("Engine", "Engine").warnings[0]).toMatchObject({ kind: "needs", isLater: false });
  });

  it("knows that a faction begins with what is needed", () => {
    expect(stepOf("Cart", "Bucket", "Rope", "Cart").warnings).toEqual([]);
  });

  it("counts only the first of two that exclude each other", () => {
    const steps = stepsOf(plan("Bucket", "Rope", "Rails", "Canal", "Lamp"), rules);
    expect(steps[3].warnings).toEqual([{ kind: "exclusive", other: refOf("Rails"), place: 3 }]);
    expect([steps[3].place, steps[3].price]).toEqual([undefined, undefined]);
    expect(steps[4].place).toBe(4);
    expect(totalOf(steps)).toMatchObject({ technologies: 4, science: scienceOf("Bucket", "Rope", "Rails", "Lamp") });
  });

  it("does not count what a quest gives, what is gone, and what only others have", () => {
    const steps = stepsOf(plan("Riddle", "Abacus", "Wings", "Bucket"), rules);
    expect(steps.map((step) => [step.place, step.warnings[0]?.kind])).toEqual([
      [undefined, "given"],
      [undefined, "gone"],
      [undefined, "otherFaction"],
      [1, undefined],
    ]);
  });

  it("leaves out what the faction begins with, if an old plan has it", () => {
    expect(stepsOf(plan("Shovel", "Bucket"), rules)).toHaveLength(1);
  });

  it("names what came before its Era in a game that was played, and counts what is gone today before it says so", () => {
    const early = (...names: string[]) => beforeTheirEra(stepsOf(plan(...names), rules), rules).map(({ era, technology }) => `${technology.name} ${era}`);
    expect(early("Bucket", "Lamp", "Engine", "Rope", "Ladder", "Canal")).toEqual(["Lamp 2", "Engine 3"]);
    expect(early("Lamp", "Bucket")).toEqual(["Lamp 2"]);
    // The first one counted in that game, as the player had it. Today nothing is known of it.
    expect(stepOf("Lamp", "Abacus", "Bucket", "Lamp").warnings).toMatchObject([{ kind: "early", has: 2 }]);
    expect(early("Abacus", "Bucket", "Lamp")).toEqual([]);
  });

  it("puts the Era that is furthest away into the total", () => {
    expect(totalOf(stepsOf(plan("Lamp", "Engine"), rules)).short).toEqual({ era: 3, missing: 3 });
    expect(totalOf(stepsOf(plan("Bucket", "Rope", "Lamp"), rules)).short).toBeUndefined();
  });
});

describe("a plan that begins in the middle of a game", () => {
  const later = (known: number) => rulesOf({ technologies: all, priceLists: lists, eras }, moles, known);

  it("costs what a player pays who reached Era 2 with 8 technologies", () => {
    // By hand: 245 + 291 + 340 + 393 + 449 + 509 + 572 = 2,799. The eighth costs 639, and with it Era 3 unlocks after 3,438.
    const prices = [...Array<number>(8).fill(30), 245, 291, 340, 393, 449, 509, 572, 639];
    const eight = [1, 2, 3, 4, 5, 6, 7, 8].map((number) => inEra(2, `Pit ${number}`, { priceList: 0, lowestPrice: 245 }));
    const answer = { technologies: eight, priceLists: [prices], eras: [{ era: 2, technologies: 8, brings: [] }, { era: 3, technologies: 16, brings: [] }] };
    const planned = eight.map(({ ref }) => ref);

    const seven = workOut(planned.slice(0, 7), rulesOf(answer, moles, 8));
    expect(seven.total).toEqual({ technologies: 7, science: 2799, withoutPrice: 0, short: undefined });
    expect([erasOf(seven), nextEra(seven.has, answer.eras)]).toEqual([[2], { era: 3, missing: 1 }]);
    const whole = workOut(planned, rulesOf(answer, moles, 8));
    expect([erasOf(whole), opensEras(whole)]).toEqual([[2, 3], [{ era: 3, science: 3438 }]]);
    // The same seven from the beginning of a game cost no less, and all of them are too early.
    expect(workOut(planned.slice(0, 7), rulesOf(answer, moles)).total).toMatchObject({ science: 2799, short: { era: 2, missing: 8 } });
  });

  it("begins with the game when nothing else is said, and never with fewer than the faction has then", () => {
    expect([undefined, 0, 1].map((known) => rulesOf({ technologies: all, priceLists: lists, eras }, moles, known).known)).toEqual([1, 1, 1]);
  });

  it("does not warn of what can be known already, and names it", () => {
    const [engine] = stepsOf(plan("Engine"), later(5));
    expect([engine.warnings, engine.perhapsKnown]).toEqual([[], [refOf("Cart")]]);
    // Era 2 opens with the third, so nobody has any of it by then.
    expect(stepsOf(plan("Engine"), later(3))[0].warnings).toContainEqual({ kind: "needs", other: refOf("Cart"), isLater: false });
    // Whoever plans it does not have it.
    expect(stepsOf(plan("Engine", "Cart"), later(5))[0].warnings).toEqual([{ kind: "needs", other: refOf("Cart"), isLater: true }]);
  });

  it("has a cheapest order of its own", () => {
    expect(namesOf(cheapestOrder(plan("Bucket", "Lamp"), rules))).toEqual(["Bucket", "Lamp"]);
    expect(namesOf(cheapestOrder(plan("Bucket", "Lamp"), later(4)))).toEqual(["Lamp", "Bucket"]);
  });

  it("begins where the reader is", () => {
    const begins = (game: MyGame) => knownIn(game, rules);
    expect(begins({ faction: moles, era: 2, technologies: 4 })).toBe(4);
    expect(begins({ faction: moles, era: 3 })).toBe(5);
    expect(begins({ era: 2 })).toBe(3);
    // That is the beginning of the game, or a game with another faction.
    expect([{}, { era: 1 }, { technologies: 1 }, { faction: herons, era: 3, technologies: 7 }].map(begins)).toEqual(Array(4).fill(undefined));
  });
});

describe("the cheapest order", () => {
  const cheapest = (...names: string[]) => namesOf(cheapestOrder(plan(...names), rules));

  it("takes the highest Era that is open at each place, and keeps the reader's order in an Era", () => {
    expect(cheapest("Rope", "Bucket", "Ladder", "Lamp", "Cart")).toEqual(["Rope", "Bucket", "Lamp", "Cart", "Ladder"]);
    expect(scienceOf("Rope", "Bucket", "Lamp", "Cart", "Ladder")).toBeLessThan(scienceOf("Rope", "Bucket", "Ladder", "Lamp", "Cart"));
  });

  it("puts what a technology needs before it", () => {
    expect(cheapest("Rope", "Bucket", "Ladder", "Lamp", "Engine", "Cart")).toEqual(["Rope", "Bucket", "Lamp", "Cart", "Engine", "Ladder"]);
  });

  it("takes the lowest Era first when nothing is open yet", () => {
    expect(cheapest("Engine", "Lamp", "Cart")).toEqual(["Lamp", "Cart", "Engine"]);
  });

  it("puts the second of a pair to the end, and leaves what has no Era where it is", () => {
    expect(cheapest("Riddle", "Rope", "Rails", "Canal", "Bucket", "Abacus")).toEqual(["Riddle", "Rope", "Bucket", "Rails", "Abacus", "Canal"]);
  });

  it("changes nothing the second time", () => {
    const once = cheapestOrder(plan("Ladder", "Rope", "Bucket", "Engine", "Lamp", "Cart", "Rails"), rules);
    expect(cheapestOrder(once, rules)).toEqual(once);
  });

  it("leaves two with the same price in the reader's order, also when they are of different Eras", () => {
    const lamp = inEra(2, "Lamp", { priceList: 0, lowestPrice: 8 });
    const cheapLamp = { ...rules, technologies: new Map(rules.technologies).set(lamp.ref.key, lamp) };
    expect(namesOf(cheapestOrder(plan("Rope", "Bucket", "Ladder", "Lamp"), cheapLamp))).toEqual(["Rope", "Bucket", "Ladder", "Lamp"]);
  });

  describe("when a late one needs an early one", () => {
    const names = ["Bucket", "Rope", "Ladder", "Lamp", "Rails", "Rocket", "Comet"];
    const late = [inEra(3, "Rocket", { requires: [refOf("Ladder")] }), inEra(3, "Comet"), inEra(3, "Tower", { requires: plan("Bucket", "Rope", "Ladder") })];
    const withRocket = rulesOf({ technologies: [...all, ...late], priceLists: lists, eras }, moles);
    const orderOf = (some: string[]) => namesOf(cheapestOrder(plan(...some), withRocket));
    const stepsIn = (some: string[]) => stepsOf(plan(...some), withRocket);
    const allOrders = (some: string[]): string[][] =>
      some.length < 2 ? [some] : some.flatMap((first) => allOrders(some.filter((one) => one !== first)).map((rest) => [first, ...rest]));

    it("finds the lowest total of all possible orders", () => {
      const inOrder = allOrders(names).map(stepsIn).filter((steps) => steps.every((step) => step.warnings.every(({ kind }) => kind !== "needs")));
      // Also below all those in which an Era comes too early.
      const lowest = Math.min(...inOrder.map((steps) => totalOf(steps).science));
      expect(inOrder.length).toBeGreaterThan(100);
      for (const some of [names, names.toReversed(), ["Comet", "Rails", "Rocket", "Rope", "Lamp", "Ladder", "Bucket"]]) {
        const steps = stepsIn(orderOf(some));
        expect(steps.flatMap((step) => step.warnings)).toEqual([]);
        expect(totalOf(steps).science).toBe(lowest);
      }
    });

    it("keeps the reader's order in each Era, and finds nothing better the second time", () => {
      expect(orderOf(names)).toEqual(["Bucket", "Ladder", "Lamp", "Rails", "Rocket", "Comet", "Rope"]);
      expect(orderOf(orderOf(names))).toEqual(orderOf(names));
    });

    it.each([
      ["Bucket Rope Lamp Rails Tower Ladder", 214, 227, ", and now nothing comes before what it needs"],
      ["Bucket Ladder Lamp Rocket Comet Rope Rails", 398, 364, ""],
      ["Bucket Rope Lamp Rocket Comet Ladder Rails", 398, 364, ""],
    ])("costs more than %s only where something came before what it needs, and says so", (some, science, cheapest, words) => {
      const [before, after] = [stepsIn(some.split(" ")), stepsIn(orderOf(some.split(" ")))];
      expect([totalOf(before).science, totalOf(after).science, repairInWords(before, after)]).toEqual([science, cheapest, words]);
    });
  });
});

describe("the list of a plan", () => {
  it("is sorted by Era without mixing up the reader's order", () => {
    expect(namesOf(sortedByEra(plan("Riddle", "Lamp", "Rope", "Cart", "Bucket", "Abacus"), rules))).toEqual(
      ["Rope", "Bucket", "Lamp", "Cart", "Riddle", "Abacus"],
    );
  });

  it("takes a technology before another one or at the end, and has it only once", () => {
    const planned = plan("Rope", "Bucket", "Lamp");
    expect(namesOf(putBefore(planned, refOf("Cart"), "Key_Bucket"))).toEqual(["Rope", "Cart", "Bucket", "Lamp"]);
    expect(namesOf(putBefore(planned, refOf("Rope")))).toEqual(["Bucket", "Lamp", "Rope"]);
    expect(namesOf(putBefore(planned, refOf("Lamp"), "Key_Rope"))).toEqual(["Lamp", "Rope", "Bucket"]);
    // Another tab has removed the one it should stand before.
    expect(namesOf(putBefore(planned, refOf("Cart"), "Key_Gone"))).toEqual(["Rope", "Bucket", "Lamp", "Cart"]);
  });

  it("gets all of a group but both of a pair, what is there and what the faction begins with", () => {
    const group = all.filter((technology) => ["Shovel", "Lamp", "Rope", "Rails", "Canal"].includes(technology.ref.name));
    const { added, leftOut } = whatToAdd(group, plan("Rope"), rules);
    expect(namesOf(added.map(({ ref }) => ref))).toEqual(["Lamp"]);
    expect(leftOut.map(namesOf)).toEqual([["Canal", "Rails"]]);
    // One of the two is chosen already, so the other stays out.
    expect(whatToAdd(group, plan("Rails"), rules).leftOut.map(namesOf)).toEqual([["Canal", "Rails"]]);
  });
});
