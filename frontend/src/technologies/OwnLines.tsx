import { use } from "react";
import { isWasted } from "@/game/buildings/forPlayer";
import { GiftName } from "@/game/GiftName";
import { yieldsIn } from "@/game/helpsWith";
import { LinesInRow } from "@/game/LinesInRow";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import { TitleIsUnseen } from "@/parts/titleIsUnseen";

interface OwnLinesProps {
  technology: Technology;
  /** Lines that are of no use to it are left out. The details name them. */
  faction?: MajorFaction;
  /** Its parts that have been said already. */
  without?: unknown[];
  /** The column with the title "Effect". A phone shows no title. */
  isInGives?: true;
}

/** What a technology does by itself, and what it hands over, one fact a line. */
export function OwnLines({ technology: { effects, gives }, faction, without = [], isInGives }: OwnLinesProps) {
  const isUnseen = use(TitleIsUnseen);
  return (
    <>
      <LinesInRow effects={effects.filter((line) => !without.includes(line) && !isWasted(yieldsIn(line), faction))} />
      {gives
        .filter((gift) => !without.includes(gift))
        .map((gift, index) => (
          <div key={index}>
            <GiftName gift={gift} withoutGives={isInGives && !isUnseen} />
          </div>
        ))}
    </>
  );
}
