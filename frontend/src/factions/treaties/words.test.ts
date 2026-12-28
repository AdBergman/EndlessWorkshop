import { treaties } from "@/game/answers/treaties";
import type { Treaty, TreatyCondition, TreatyPrice } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { textInWords } from "@/game/words";
import {
  alsoIn,
  closedInWords,
  conditionInWords,
  discountsInWords,
  endsOfPrice,
  forEveryPrice,
  howLong,
  lowestOpinionFor,
  neverInWords,
  opinionsInWords,
  sharedByPrices,
  sharedStart,
  whoInWords,
  withoutStart,
} from "./words";

const [porridge, , bell] = treaties.treaties;
const owl: Ref = { kind: "majorFaction", key: "Owl", name: "Owl Court" };
const reed: Ref = { kind: "majorFaction", key: "Reed", name: "Reed Folk" };
const price = (some: Partial<TreatyPrice>): TreatyPrice => ({
  paidIn: { kind: "term", key: "Shells", name: "Shells" },
  base: 0,
  perOpinion: 0,
  lowest: 0,
  highest: 0,
  changes: [],
  ...some,
});
const asks = (side: TreatyCondition["side"], mustNot: boolean, ...factions: Ref[]): TreatyCondition => ({
  text: "",
  side,
  mustNot,
  factions,
  givenBy: [],
  amountNotKnown: false,
});

describe("the first words of the texts of a group", () => {
  const link = { kind: "term", key: "Treaty", name: "Treaty" } as const;
  const texts = [
    [{ text: "Signing this " }, { text: "Treaty", link }, { text: " will warm both." }],
    [{ text: "Signing this " }, { text: "Treaty", link }, { text: " will wake the other." }],
  ];

  it("are the whole words that all of them share", () => {
    expect(sharedStart(texts)).toBe("Signing this Treaty will ");
    expect(sharedStart([texts[0], [{ text: "Served cold." }]])).toBe("");
    expect(sharedStart([texts[0]])).toBe("");
  });

  it("go from a row, which begins with a capital again", () => {
    expect(withoutStart(texts[0], sharedStart(texts))).toEqual([{ text: "Warm both." }]);
    expect(withoutStart(texts[0], "Signing ")).toEqual([{ text: "This " }, ...texts[0].slice(1)]);
    expect(withoutStart(texts[0], "")).toBe(texts[0]);
  });
});

describe("the price of a treaty", () => {
  it("says its two ends, the higher first", () => {
    expect(endsOfPrice(price({ base: 1000, perOpinion: 10, lowest: 0, highest: 2000 }), -100, 100)).toBe("2,000 at opinion 100, free at −100");
    expect(endsOfPrice(price({ base: 25, perOpinion: -0.25, lowest: 5, highest: 50 }), -100, 100)).toBe("50 at opinion −100, 5 at 100");
    expect(endsOfPrice(price({ base: 50, lowest: 50, highest: 50 }), -100, 100)).toBeUndefined();
  });

  it("ends where the treaty does", () => {
    expect(lowestOpinionFor(bell, treaties)).toBe(-30);
    expect(lowestOpinionFor(porridge, treaties)).toBe(-100);
    expect(endsOfPrice(bell.toPropose, -30, 100)).toBe("90 at opinion 100, 25 at −30");
  });

  it("does not repeat what holds for all of them", () => {
    const changes = (...some: string[]) => some.map((text) => ({ text, factions: [] }));
    const one = { toPropose: price({}), toRevoke: price({ highest: 9, most: 90, changes: changes("at night", "tides") }) };
    const other = { toPropose: price({ highest: 7, most: 90, changes: changes("tides") }) };
    expect(sharedByPrices([one, other] as Treaty[])).toEqual({ changes: ["tides"], most: 90, paidIn: "Shells" });
    expect(sharedByPrices([{ toPropose: price({}) }] as Treaty[])).toEqual({ changes: [] });
    expect(sharedByPrices(treaties.treaties)).toEqual({ changes: [], most: undefined, paidIn: "Say" });
  });

  it("says such a change of every price", () => {
    expect(forEveryPrice("from noon on, that times the hours so far")).toBe("From noon on, every price is multiplied by the hours so far.");
    expect(forEveryPrice("twice as much at night")).toBe("For every price: twice as much at night.");
  });
});

describe("who can have a treaty", () => {
  const words = (eitherWay: boolean, ...conditions: TreatyCondition[]) => whoInWords({ conditions, eitherWay }).map((one) => one.words);

  it("says it in one line, whichever way the file asks it", () => {
    expect(words(false, asks("proposer", true, owl), asks("other", true, owl))).toEqual(["Not with the Owl Court"]);
    expect(words(true, asks("proposer", true, owl, reed), asks("other", true, owl, reed))).toEqual(["Not with the Owl Court or the Reed Folk"]);
    expect(words(false, asks("proposer", true, owl), asks("proposer", true, reed))).toEqual(["Not for the Owl Court or the Reed Folk"]);
    expect(words(false, asks("proposer", true, owl), asks("other", false, reed))).toEqual(["Not for the Owl Court", "Only with the Reed Folk"]);
    expect(words(false, asks("proposer", false, owl), asks("other", true, owl))).toEqual(["You are the Owl Court, the other is not"]);
    expect(words(true, asks("proposer", false, owl), asks("other", true, owl))).toEqual(["One of you is the Owl Court, the other is not"]);
    expect(words(true, asks("other", true, owl))).toEqual(["One of you is not the Owl Court"]);
    expect(words(false, asks("proposer", false))).toEqual([]);
  });

  it("marks those lines that shut somebody out", () => {
    const conditions = [asks("proposer", true, owl), asks("other", false, reed)];
    expect(whoInWords({ conditions, eitherWay: false }).map(({ shutsOut }) => shutsOut)).toEqual([true, false]);
  });
});

it("says when a treaty can be had outside of peace too", () => {
  expect(alsoIn({ notIn: ["War"] })).toBe("Also in a truce");
  expect(alsoIn({ notIn: [] })).toBe("Also in a war or a truce");
  expect(alsoIn({ notIn: ["War", "Truce"] })).toBeUndefined();
  expect(alsoIn({ notIn: ["Peace"] })).toBeUndefined();
});

it("says how long one lasts, or that nobody knows", () => {
  expect(howLong({ turns: 30, turnsNotKnown: false })).toBe("30 turns");
  expect(howLong({ turnsNotKnown: true })).toBe("How long: Not known");
  expect(howLong({ turnsNotKnown: false })).toBe("No set end");
  expect(howLong({ turnsNotKnown: false, truce: 4 })).toBeUndefined();
});

describe("a condition", () => {
  const opinion = { ...asks("proposer", true), text: "your public opinion about the other empire is not Frosty", belowOpinion: -30 };
  const horn: Ref = { kind: "technology", key: "Horn", name: "Horn" };
  const hum: Ref = { kind: "trait", key: "Hum", name: "Hum" };
  const lost: Ref = { kind: "quest", key: "Lost", name: "A Lost Slipper" };
  const words = (condition: TreatyCondition) => textInWords(conditionInWords(condition));

  it("says from where on an opinion is good enough", () => {
    expect(words(opinion)).toBe("your public opinion about the other empire is −30 or higher");
    expect(words({ ...opinion, mustNot: false, text: "your opinion is Frosty" })).toBe("your opinion is Frosty (below −30)");
  });

  it("asks only the one who proposes for a technology", () => {
    expect(conditionInWords({ ...asks("proposer", false), thing: horn, text: "you have researched Horn" })).toEqual([
      { text: "Horn", link: horn },
      { text: " researched by the one who proposes" },
    ]);
  });

  it("closes a treaty for a faction, with how others get what it asks for", () => {
    const never = (condition: TreatyCondition, signedByBoth = false) => textInWords(neverInWords({ signedByBoth }, condition));
    const trait = { ...asks("proposer", false), thing: hum };
    expect(never({ ...trait, givenBy: [{ ref: horn, era: 4, factions: [owl] }] })).toBe(
      "Never yours to declare: only with the trait Hum, which the Owl Court get from Horn in Era\u00a04",
    );
    expect(never({ ...trait, factions: [reed], givenBy: [{ ref: lost, factions: [owl] }] })).toBe(
      "Never yours to declare: only with the trait Hum, which the Reed Folk begin with and the Owl Court get from the quest A Lost Slipper",
    );
    expect(never({ ...trait, mustNot: true }, true)).toBe("Never yours to sign: you have the trait Hum");
    expect(never(asks("proposer", true, owl, reed))).toBe("Never yours to declare: its rule shuts out the Owl Court or the Reed Folk");
    expect(never(asks("proposer", false, reed))).toBe("Never yours to declare: only for the Reed Folk");
  });
});

it("counts what is closed, and what still reaches the reader", () => {
  expect(closedInWords(22, 3, 3)).toBe("3 of the 22 treaties are never yours to propose, and their rows say why. Others can still declare all of them to you.");
  expect(closedInWords(22, 10, 4)).toContain("Others can still declare 4 of them to you; the other 6 are muted.");
  expect(closedInWords(22, 1, 1)).toBe("1 of the 22 treaties is never yours to propose, and its row says why. Others can still declare it to you.");
  expect(closedInWords(22, 2, 0)).toContain("They are muted.");
});

it("says whose public opinion changes, and for how long", () => {
  const [, loan, , nod] = treaties.treaties;
  expect(opinionsInWords(porridge.opinions)).toEqual(["Public opinion of you: −60 for 9 turns with them, −25 for 11 turns with all others"]);
  expect(opinionsInWords(loan.opinions)).toEqual(["Public opinion of each other: +7 for 10 turns"]);
  expect(opinionsInWords(nod.opinions)).toEqual([
    "Public opinion of each other: +4 for 5 turns, +8 for 5 turns from the 3rd recent one on",
    "When you revoke it: −5 for 9 turns with them",
  ]);
  expect(opinionsInWords(bell.opinions)).toEqual([]);
});

it("names what makes treaties cheaper, but not for one that costs nothing", () => {
  const [awake, stare] = treaties.discounts;
  const words = (...some: typeof treaties.discounts) => textInWords(discountsInWords(some, treaties.treaties));
  expect(words(awake, stare)).toBe("Discounts: 20% off all with the status Wide Awake for 8 turns; 100% off Cold Porridge with the trait Stare");
  expect(words({ ...stare, only: [treaties.treaties[1].ref] })).toBe("");
});
