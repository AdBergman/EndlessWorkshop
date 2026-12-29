import type { Adjacency, Building } from "@/game/cityTypes";

const limits: Record<NonNullable<Building["limit"]>, string> = {
  onePerCity: "one per City",
  onePerEmpire: "one per empire",
  onePerSettlement: "one per City or camp",
  onePerTerritory: "one per Territory",
  onePerWorld: "one per world",
};

/** Undefined where only the room in a City sets one. */
export const limitInWords = ({ limit }: Building) => limit && limits[limit];

export const oneOf = new Intl.ListFormat("en-GB", { type: "disjunction" });

/** For a line that counts once: "Only the first Works counts". */
export const onlyFirstInWords = (names = "") => `Only the first ${names}`.trimEnd() + " counts";

/** Before the names of what stands beside a District. */
export const besideInWords = ({ each }: Adjacency, [first = ""]: string[]) =>
  each ? "Each" : /^[aeiou]/i.test(first) ? "Beside an" : "Beside a";
