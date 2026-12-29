import { isWasted } from "@/game/buildings/forPlayer";
import { GiftName } from "@/game/GiftName";
import { yieldsIn } from "@/game/helpsWith";
import { LinesInRow } from "@/game/LinesInRow";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";

interface OwnLinesProps {
  technology: Technology;
  /** Lines that are of no use to it are left out. The details name them. */
  faction?: MajorFaction;
  /** Its parts that have been said already. */
  without?: unknown[];
}

/** What a technology does by itself, and what it hands over, one fact a line. */
export function OwnLines({ technology: { effects, gives }, faction, without = [] }: OwnLinesProps) {
  return (
    <>
      <LinesInRow effects={effects.filter((line) => !without.includes(line) && !isWasted(yieldsIn(line), faction))} />
      {gives
        .filter((gift) => !without.includes(gift))
        .map((gift, index) => (
          <div key={index}>
            <GiftName gift={gift} />
          </div>
        ))}
    </>
  );
}
