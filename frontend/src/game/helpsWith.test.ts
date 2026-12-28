import { amountAsText, helpOf, isHelping, yieldsIn } from "./helpsWith";
import type { Change, EffectLine } from "./types";

const line = (change?: Change): EffectLine => ({ text: [{ text: "Any words" }], change });

it("says what a line does for who is short of a yield", () => {
  const all = line({ how: "gives", of: ["dust", "food"] });
  expect(yieldsIn(all)).toEqual(["dust", "food"]);
  expect(helpOf(all, "food")).toBe("gives");
  expect(helpOf(all, "science")).toBeUndefined();
  expect(helpOf(all, undefined)).toBeUndefined();
  expect(yieldsIn(line())).toEqual([]);
  expect(helpOf(line(), "food")).toBeUndefined();
});

it("counts what gives and what saves as help, and no loss", () => {
  expect(isHelping(line({ how: "gives", of: ["dust"] }), "dust")).toBe(true);
  expect(isHelping(line({ how: "saves", of: ["dust"] }), "dust")).toBe(true);
  expect(isHelping(line({ how: "takes", of: ["dust"] }), "dust")).toBe(false);
  expect(isHelping(line(), "dust")).toBe(false);
});

it("writes an amount as the game does", () => {
  expect(amountAsText("dust", 1200)).toEqual([{ text: "+1,200 " }, { text: " Dust", icon: "DustColored" }]);
  expect(amountAsText("food", -3)).toEqual([{ text: "−3 " }, { text: " Food", icon: "FoodColored" }]);
});
