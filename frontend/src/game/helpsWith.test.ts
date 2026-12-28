import { cities } from "./answers/cities";
import { heroes } from "./answers/heroes";
import { amountAsText, helpOf, yieldsIn } from "./helpsWith";
import type { Text } from "./types";

const dust = (text: string) => ({ text, icon: "DustColored" });
const food = (text: string) => ({ text, icon: "FoodColored" });
const helps = (...line: Text) => helpOf(line);

describe("what a line helps with", () => {
  it("is what it adds, whenever that is", () => {
    expect(helps({ text: "+20 " }, dust(" Dust"))).toEqual({ gives: ["dust"], saves: [], takes: [] });
    expect(helps({ text: "+15% " }, dust(" Dust in this City"))).toEqual({ gives: ["dust"], saves: [], takes: [] });
    expect(helps({ text: "+(2 × level of the Barn) " }, dust(" Dust"))).toEqual({ gives: ["dust"], saves: [], takes: [] });
  });

  it("is not what stands there to say where or when", () => {
    expect(helps({ text: "+2 " }, dust(" Dust on "), food(" Barns")).gives).toEqual(["dust"]);
    expect(helps({ text: "+1" }, food("Food on Tile producing "), dust(" Dust")).gives).toEqual(["food"]);
    expect(helps({ text: "+300 Moths on " }, food("Barns")).gives).toEqual([]);
    expect(helps({ text: "+100 " }, dust(" Dust reward from Raze")).gives).toEqual([]);
  });

  it("can be several at once", () => {
    expect(helps({ text: "+100% " }, food("Food "), dust("Dust per Level")).gives).toEqual(["food", "dust"]);
  });

  it("is what it saves", () => {
    expect(helps({ text: "-25% " }, food(" Food consumption on Moths"))).toEqual({ gives: [], saves: ["food"], takes: [] });
    expect(helps({ text: "-50% " }, dust(" Dust Upkeep on Moths"))).toEqual({ gives: [], saves: ["dust"], takes: [] });
  });

  it("is nothing for a loss and for a higher price", () => {
    expect(helps({ text: "-1 " }, dust(" Dust per Moth"))).toEqual({ gives: [], saves: [], takes: ["dust"] });
    expect(helps({ text: "+50% " }, dust(" Dust cost on Barns"))).toEqual({ gives: [], saves: [], takes: ["dust"] });
  });

  it("is the same as the backend reads from the lines", () => {
    for (const { effects, yields, saves } of [...cities.improvements, ...heroes.councilorEffects]) {
      expect(effects.flatMap(({ text }) => helpOf(text).gives)).toEqual(yields.map((one) => one.of));
      expect(effects.flatMap(({ text }) => helpOf(text).saves)).toEqual(saves);
    }
  });

  it("can be asked of a loss too, by what it takes", () => {
    expect(yieldsIn([{ text: "-1 " }, food(" Food per Moth")])).toEqual(["food"]);
  });
});

it("writes an amount as the game does", () => {
  expect(amountAsText("dust", 1200)).toEqual([{ text: "+1,200 " }, dust(" Dust")]);
  expect(amountAsText("food", -3)).toEqual([{ text: "−3 " }, food(" Food")]);
});
