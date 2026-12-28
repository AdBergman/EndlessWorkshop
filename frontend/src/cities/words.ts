import type { Building } from "@/game/cityTypes";
import type { MajorFaction } from "@/game/types";
import { eraOf } from "./cityList";

type Limit = NonNullable<Building["limit"]>;

/** Under a name in the table. One in each City is what a reader expects of an improvement. */
const shortLimits: Record<Limit, string | undefined> = {
  onePerCity: undefined,
  onePerEmpire: "One per Empire",
  onePerSettlement: "One per City or camp",
  onePerTerritory: "One per Territory",
  onePerWorld: "One in the world",
};

const limits: Record<Limit, string> = {
  onePerCity: "one in each City",
  onePerEmpire: "one in the whole empire",
  onePerSettlement: "one in each City or camp",
  onePerTerritory: "one in each Territory",
  onePerWorld: "one in the whole world",
};

export const shortLimitOf = ({ limit }: Building) => limit && shortLimits[limit];

/** "Era 2 · one in each City". */
export function whenAndHowMany(building: Building, faction?: MajorFaction): string {
  const era = eraOf(building, faction);
  // A City has room for only so many Districts.
  return `${era ? `Era ${era}` : "No fixed Era"} · ${building.limit ? limits[building.limit] : "no limit of its own"}`;
}
