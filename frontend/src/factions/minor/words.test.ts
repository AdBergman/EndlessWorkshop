import type { Ref } from "@/game/types";
import { risingPrice, whoHasIt } from "./words";

const ref = (kind: Ref["kind"], name: string): Ref => ({ kind, key: name, name });
const [reeds, lanterns, owls] = ["Reeds", "Lanterns", "Owls"].map((name) => ref("majorFaction", name));
const say = ref("term", "Say");
const part = (amount: number, per: string, perEra = false) => ({ amount, per, perEra });

describe("risingPrice", () => {
  it("says what the first one costs, and what makes the next ones dearer", () => {
    const rises = { base: 100, by: [part(50, "Moon", true), part(1000, "songs sung")], times: "mood" };
    expect(risingPrice({ amount: "a rule", currency: say, rises }, "song before")).toBe(
      "150 Say in Era\u00a01, 50 more in each later Era, 1,000 more for each song before",
    );
    expect(risingPrice({ amount: "50 per Moon", currency: say, rises: { base: 0, by: [part(50, "Moon", true)] } })).toBe(
      "50 Say in Era\u00a01, 50 more in each later Era",
    );
  });

  it("counts on where the first one is free", () => {
    const rises = { base: 0, by: [part(100, "choir")] };
    expect(risingPrice({ amount: "100 per choir", currency: say, rises }, "one before")).toBe("The first is free, then 100 Say, 200, 300 …");
  });

  it("leaves a plain price and a rule of another form as they are", () => {
    expect(risingPrice({ amount: "1200", currency: say })).toBe("1,200 Say");
    const rises = { base: 0, by: [part(1, "Moth"), part(2, "Moon"), part(3, "Song")] };
    expect(risingPrice({ amount: "by the moths", currency: say, rises }, "one before")).toBe("by the moths Say");
  });
});

describe("whoHasIt", () => {
  it("names the few, whether they have it or not", () => {
    const all = [reeds, lanterns, owls];
    expect(whoHasIt([], all)).toBeUndefined();
    expect(whoHasIt(all, all)).toBeUndefined();
    expect(whoHasIt([reeds, owls], all)).toBe("not for the Lanterns");
    expect(whoHasIt([owls], all)).toBe("only for the Owls");
    // The Owls have it, but here it is only about the others.
    expect(whoHasIt([reeds, owls], [reeds, lanterns])).toBe("only for the Reeds");
  });
});
