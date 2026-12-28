import type { Adjacency, Building } from "@/game/cityTypes";

const limits: Record<NonNullable<Building["limit"]>, string> = {
  onePerCity: "one in each City",
  onePerEmpire: "one in the whole empire",
  onePerSettlement: "one in each City or camp",
  onePerTerritory: "one in each Territory",
  onePerWorld: "one in the whole world",
};

export const limitInWords = ({ limit }: Building) => limit && limits[limit];

export const oneOf = new Intl.ListFormat("en-GB", { type: "disjunction" });

/** For a line that counts once. */
export const secondInWords = ({ amount = 0 }: Adjacency, names: string) =>
  `A second ${names} ${amount < 0 ? "takes no more" : "adds nothing"}`;
