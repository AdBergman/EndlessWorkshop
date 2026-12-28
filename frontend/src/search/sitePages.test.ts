import { sitePagesFor } from "./sitePages";

describe("the pages of the site that a search finds", () => {
  it.each([
    ["win", ["Winning"]],
    ["how to win the game?", ["Winning"]],
    ["Victory", ["Winning"]],
    ["win by influence", ["Winning"]],
    ["influence victory", ["Winning"]],
    ["victory paths", ["Winning", "The paths to victory"]],
    ["day of reckoning", ["The paths to victory"]],
    ["diffic", ["Difficulty"]],
    ["game speed", ["Game speed"]],
    ["how does approval work", ["How Approval works"]],
    ["unhappy", ["How Approval works"]],
    ["too many cities", ["How Approval works"]],
    ["custom faction", ["Custom faction"]],
    ["traits", ["Custom faction"]],
    ["how do I make my own faction", ["Custom faction"]],
    ["retaliate", ["How a fight works"]],
    ["how does damage work", ["How a fight works"]],
    ["mods", ["Mods"]],
    ["install mods", ["Mods"]],
    ["essentials pack", ["Mods"]],
    ["info", ["Info"]],
    ["about this site", ["Info"]],
    ["icons", ["All icons"]],
    ["what does the icon mean", ["All icons"]],
    ["status icons", ["All icons"]],
  ])("%s", (question, names) => {
    expect(sitePagesFor(question).map(({ name }) => name)).toEqual(names);
  });

  // The last one is a page too, but the server knows it as a word of the game.
  it.each(["wind", "sp", "movement speed", "how to", "game", "endless", "won't rest", "approval failure", "cities", "many", "faction", "my", "pack", "status"])("not %s", (question) => {
    expect(sitePagesFor(question)).toEqual([]);
  });

  it("not where something in the game is called that", () => {
    expect(sitePagesFor("victory gardens", true)).toEqual([]);
    expect(sitePagesFor("victory", true).map(({ name }) => name)).toEqual(["Winning"]);
  });
});
