import { sitePagesFor } from "./sitePages";

describe("the pages of the site that a search finds", () => {
  it.each([
    ["win", ["Winning"]],
    ["how to win the game?", ["Winning"]],
    ["Victory", ["Winning"]],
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
  ])("%s", (question, names) => {
    expect(sitePagesFor(question).map(({ name }) => name)).toEqual(names);
  });

  // The last one is a page too, but the server knows it as a word of the game.
  it.each(["wind", "sp", "movement speed", "how to", "game", "endless", "score victory", "approval failure", "cities", "many", "faction", "my"])("not %s", (question) => {
    expect(sitePagesFor(question)).toEqual([]);
  });
});
