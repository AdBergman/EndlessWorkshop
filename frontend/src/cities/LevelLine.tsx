import type { Building, DistrictLevel } from "@/game/cityTypes";
import { forWhom, theFactions, useFactions } from "@/game/forWhom";
import { isFor } from "@/game/isFor";
import type { MajorFaction } from "@/game/types";
import { needInWords } from "./words";

interface LevelLineProps {
  level: DistrictLevel;
  building: Building;
  /** Undefined: what every faction needs. */
  faction?: MajorFaction;
}

/** "Level 2 with 4 Districts beside it", and for whom, where that is not everybody who has the District. */
export function LevelLine({ level: { number, name, needs }, building: { ref, onlyFor }, faction }: LevelLineProps) {
  const factions = useFactions(needs);
  const own = needs.filter((need) => isFor(need, faction));
  return own.map((need, index) => {
    const isForSome = !faction && need.onlyFor.length > 0 && need.onlyFor.length !== onlyFor.length;
    return (
      <p key={index}>
        Level {number} with {needInWords(need)} beside it
        {isForSome && own.length > 1 && index > 0 && `, for ${theFactions(need.onlyFor)}`}
        {isForSome && own.length === 1 && `, ${forWhom(need.onlyFor, factions)}`}
        {name && name !== ref.name && ` · ${name}`}
        {need.notConfirmed && ": not certain, the game's data does not say it"}
      </p>
    );
  });
}
