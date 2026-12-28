import { oneOf } from "./kinds";
import type { Hit, StatusOn } from "./types";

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

/** "Unit", and of a status also what it stands on: "Status on a Unit, in battle". */
export function kindOf({ ref, on, inBattle }: Pick<Hit, "ref" | "on" | "inBattle">): string {
  if (on === "publicOpinion") return oneOf(on);
  return on ? `${oneOf(ref.kind)} ${onWhat({ on, inBattle })}` : oneOf(ref.kind);
}
