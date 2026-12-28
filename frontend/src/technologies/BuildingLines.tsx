import type { Player } from "@/game/buildings/forPlayer";
import { Gives } from "@/game/buildings/Gives";
import { neighbourLinesOf } from "@/game/buildings/linesOf";
import type { Building, District } from "@/game/cityTypes";

interface BuildingLinesProps {
  building: Building;
  /** For what its neighbours add. */
  district?: District;
  player: Player;
}

/** All that a building gives, line by line, and what a District gets from its neighbours. */
export function BuildingLines({ building, district, player }: BuildingLinesProps) {
  const givesItself = building.effects.length + building.givesUnits.length > 0;
  const neighbours = district ? neighbourLinesOf(district, player) : [];
  return (
    <>
      {(givesItself || neighbours.length === 0) && <Gives building={building} player={player} nothing="Nothing by itself" />}
      {neighbours.map(({ content }, index) => (
        <p key={index}>{content}</p>
      ))}
    </>
  );
}
