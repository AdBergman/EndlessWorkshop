import type { Player } from "@/game/buildings/forPlayer";
import { Gives } from "@/game/buildings/Gives";
import { Lines } from "@/game/buildings/Lines";
import { neighbourLinesOf } from "@/game/buildings/linesOf";
import type { Building, District } from "@/game/cityTypes";

interface BuildingLinesProps {
  building: Building;
  /** For its adjacency. */
  district?: District;
  player: Player;
}

/** All that a building gives, line by line, and the adjacency of a District. */
export function BuildingLines({ building, district, player }: BuildingLinesProps) {
  const givesItself = building.effects.length + building.givesUnits.length > 0;
  const neighbours = district ? neighbourLinesOf(district, player) : [];
  return (
    <>
      {(givesItself || neighbours.length === 0) && <Gives building={building} player={player} nothing="–" />}
      <Lines lines={neighbours} />
    </>
  );
}
