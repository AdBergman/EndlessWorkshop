import { sitePagesFor } from "./sitePages";

describe("the pages of the site that a search finds", () => {
  it.each([
    ["win", ["Winning"]],
    ["how to win the game?", ["Winning"]],
    ["Victory", ["Winning"]],
    ["win by influence", ["Winning"]],
    ["influence victory", ["Winning"]],
    ["victory paths", ["Winning", "Victory paths"]],
    ["day of reckoning", ["Victory paths"]],
    ["diffic", ["Difficulty"]],
    ["game speed", ["Game speed"]],
    ["how does approval work", ["Approval"]],
    ["unhappy", ["Approval"]],
    ["too many cities", ["Approval"]],
    ["adjacency", ["Adjacency"]],
    ["adjacent", ["Adjacency"]],
    ["neighbour", ["Adjacency"]],
    ["how do district neighbors work", ["Adjacency"]],
    ["beside a district", ["Adjacency"]],
    ["custom faction", ["Custom faction"]],
    ["traits", ["Custom faction"]],
    ["how do I make my own faction", ["Custom faction"]],
    ["retaliate", ["How a fight works"]],
    ["how does damage work", ["How a fight works"]],
    ["how research works", ["How research works"]],
    ["how do eras work", ["How research works"]],
    ["how heroes work", ["How Heroes work"]],
    ["how does the council work?", ["How Heroes work"]],
    ["how do hero points work", ["How skills work"]],
    ["how equipment works", ["How equipment works"]],
    ["how do districts work", ["How Districts work"]],
    ["resource boosters work", ["How resources work"]],
    ["how do quests work", ["How quests work"]],
    ["how does a custom faction work", ["Custom faction"]],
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
  it.each(["wind", "sp", "movement speed", "how to", "game", "endless", "won't rest", "approval failure", "cities", "many", "faction", "my", "pack", "status", "research", "heroes", "works", "how it works", "hero skills"])("not %s", (question) => {
    expect(sitePagesFor(question)).toEqual([]);
  });

  it("not where something in the game is called that", () => {
    expect(sitePagesFor("victory gardens", true)).toEqual([]);
    expect(sitePagesFor("victory", true).map(({ name }) => name)).toEqual(["Winning"]);
  });
});
