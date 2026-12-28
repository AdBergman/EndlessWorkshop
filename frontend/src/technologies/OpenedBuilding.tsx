import type { Player } from "@/game/buildings/forPlayer";
import { Gives } from "@/game/buildings/Gives";
import { neighbourLinesOf } from "@/game/buildings/linesOf";
import { limitInWords } from "@/game/buildings/words";
import type { CitiesAnswer } from "@/game/cityTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { findBuilding, priceOf } from "./openedBuildings";

interface OpenedBuildingProps {
  thing: Ref;
  cities?: CitiesAnswer;
  player: Player;
}

/** What a City may build now: the price, how many, and all that it gives. Until that is loaded, the name alone. */
export function OpenedBuilding({ thing, cities, player }: OpenedBuildingProps) {
  const { building, district } = findBuilding(thing.key, cities);
  if (!building) return <ThingLink thing={thing} />;
  const givesItself = building.effects.length + building.givesUnits.length > 0;
  const neighbours = district ? neighbourLinesOf(district, player) : [];
  return (
    <>
      <ThingLink thing={thing} />
      <span className="muted"> · {[priceOf(building), limitInWords(building)].filter(Boolean).join(" · ")}</span>
      {(givesItself || neighbours.length === 0) && <Gives building={building} player={player} nothing="Nothing by itself" />}
      {neighbours.map(({ content }, index) => (
        <p key={index}>{content}</p>
      ))}
    </>
  );
}
