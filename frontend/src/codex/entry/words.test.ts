import type { Cause, Reach, StatusEnd } from "@/game/codexTypes";
import { howItEnds } from "./ends";
import sameWords from "./sameWords.json";
import { howItComes } from "./words";

describe("a status in battle", () => {
  it.each(sameWords.ends)("says how it ends: $says", ({ says, ends, causes }) => {
    const broughtBy = Object.entries(causes).map(([name, lasts]): Cause => ({ by: { kind: "ability", key: name, name }, lasts: lasts as Cause["lasts"] }));
    expect(howItEnds({ status: { on: "unit", good: false, inBattle: true, ends: ends as StatusEnd[] | undefined }, broughtBy }).join(" ")).toBe(says);
  });

  it.each(sameWords.reaches)("says who gets it: $says", ({ says, reaches, good }) => {
    expect(howItComes({ reaches: reaches as Reach[] }, !good)).toBe(says);
  });
});
