import { amountOnMap, tidefallsOf, turnsInWords, turnsOfTidefall, wholeTurns } from "./winning";

describe("how much a path asks for", () => {
  // The rules of Stature and Supremacy in the real game, for the map that the page begins with.
  it.each([
    [{ share: 8.5, plus: 3, always: 0.85 }, 24],
    [{ share: 7.5, plus: 2, always: 1.5 }, 32],
  ])("depends on the map: %o", (rule, amount) => {
    expect(amountOnMap(rule, { territories: 100, empires: 6 })).toBe(amount);
  });
});

describe("the turns of a Tidefall", () => {
  it.each([
    [{ from: 34, to: 37 }, 1, "34 to 37"],
    [{ from: 75, to: 95 }, 2, "150 to 190"],
    // Rounded up, as the game does it with its last turn.
    [{ from: 75, to: 95 }, 0.728, "about 55 to 70"],
    [{ from: 275, to: 275 }, 0.728, "about 201"],
    // 110.00000000000001 in a browser.
    [{ from: 100, to: 100 }, 1.1, "110"],
  ])("%o at a speed of %d", (turns, factor, words) => {
    expect(turnsInWords(turns, factor)).toBe(words);
  });

  it("are whole ones to hold something", () => {
    expect([10, 7.5].map(wholeTurns)).toEqual(["10", "7 or 8"]);
  });

  const maps = [
    { name: "Lake", tidefalls: [{ from: 10, to: 14 }, { from: 90, to: 90 }] },
    { name: "Puddles", tidefalls: [{ from: 5, to: 6 }, { from: 90, to: 90 }] },
    { name: "Ponds", tidefalls: [{ from: 5, to: 6 }, { from: 90, to: 90 }] },
    { name: "Any", tidefalls: null },
  ];

  it("stand twice only where a type of map has others", () => {
    expect(tidefallsOf(maps)).toEqual([
      { tidefall: 1, isLast: false, from: 10, to: 14 },
      { tidefall: 1, isLast: false, from: 5, to: 6, on: ["Puddles", "Ponds"] },
      { tidefall: 2, isLast: true, from: 90, to: 90 },
    ]);
  });

  it("reach from the earliest to the latest on any map", () => {
    expect(turnsOfTidefall(maps, 1)).toEqual({ from: 5, to: 14 });
    expect(turnsOfTidefall([maps[3]], 1)).toBeUndefined();
  });
});
