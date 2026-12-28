import { treaties } from "@/game/answers/treaties";
import type { Treaty, TreatyCondition, TreatyPrice } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { alsoIn, endsOfPrice, forEveryPrice, lowestOpinionFor, sharedByPrices, sharedStart, whoInWords, withoutStart } from "./words";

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
    const one = { toPropose: price({}), toCancel: price({ highest: 9, most: 90, changes: changes("at night", "tides") }) };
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
