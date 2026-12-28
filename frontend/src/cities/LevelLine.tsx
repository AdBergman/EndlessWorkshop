import type { Building, DistrictLevel } from "@/game/cityTypes";
import { isFor } from "@/game/isFor";
import type { MajorFaction } from "@/game/types";
import { needInWords, ofFactions } from "./words";

interface LevelLineProps {
  level: DistrictLevel;
  building: Building;
  /** Undefined: what every faction needs. */
  faction?: MajorFaction;
}

/** "Level 2 with 4 Districts beside it", and for whom, where that is not everybody who has the District. */
export function LevelLine({ level: { number, name, needs }, building: { ref, onlyFor }, faction }: LevelLineProps) {
  const own = needs.filter((need) => isFor(need, faction));
  return own.map((need, index) => {
    const isForSome = !faction && need.onlyFor.length > 0 && need.onlyFor.length !== onlyFor.length;
    return (
      <p key={index}>
        Level {number} with {needInWords(need)} beside it
        {isForSome && own.length > 1 && index > 0 && `, ${ofFactions(need.onlyFor)}`}
        {isForSome && own.length === 1 && `, ${ofFactions(need.onlyFor)} only`}
        {name && name !== ref.name && ` · ${name}`}
        {need.notConfirmed && ": not certain, the game data does not say it"}
      </p>
    );
  });
}
