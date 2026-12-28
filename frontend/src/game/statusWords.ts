import type { StatusOn } from "./types";

const places: Record<Exclude<StatusOn, "publicOpinion" | "unit">, string> = {
  army: "on an Army",
  empire: "on an Empire",
  haven: "on a Haven",
  hero: "on a Hero",
  observatory: "on an Observatory",
  population: "on a Population",
  settlement: "on a City or Camp",
  territory: "on a Territory",
};

/** What a status stands on: "on a Unit, in battle". Two statuses can have the same name, and only this tells them apart. */
export function onWhat({ on, inBattle }: { on: StatusOn; inBattle?: true }): string | undefined {
  // Its kind says it: "Reason of public opinion".
  if (on === "publicOpinion") return undefined;
  if (on === "unit") return inBattle ? "on a Unit, in battle" : "on a Unit, on the map";
  return places[on];
}
