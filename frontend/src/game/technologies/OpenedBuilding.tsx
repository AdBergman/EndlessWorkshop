import type { Player } from "@/game/buildings/forPlayer";
import { limitInWords } from "@/game/buildings/words";
import type { CitiesAnswer } from "@/game/cityTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { BuildingLines } from "./BuildingLines";
import { findBuilding, priceOf } from "./openedBuildings";

interface OpenedBuildingProps {
  thing: Ref;
  cities?: CitiesAnswer;
  player: Player;
}

/** What a City may build now: the price, its limit, and all that it gives. Until that is loaded, the name alone. */
export function OpenedBuilding({ thing, cities, player }: OpenedBuildingProps) {
  const { building, district } = findBuilding(thing.key, cities);
  return (
    <>
      <h3>
        <ThingLink thing={thing} />
      </h3>{" "}
      {building && (
        <>
          <small>
            {priceOf(building)}
            {building.limit && `, ${limitInWords(building)}`}
          </small>
          <BuildingLines building={building} district={district} player={player} />
        </>
      )}
    </>
  );
}
