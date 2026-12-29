import { isHelping } from "@/game/helpsWith";
import type { CouncilorEffect } from "@/game/heroTypes";
import { joinAlike, linesIn } from "@/game/joinedLines";
import { LinesInRow } from "@/game/LinesInRow";
import type { FoundIn } from "@/game/sentences";
import type { EffectLine, YieldKind } from "@/game/types";
import { fitsInRow } from "./words";

interface InCouncilProps {
  councilor: CouncilorEffect;
  foundIn: FoundIn[];
  helps?: YieldKind;
}

/** The kind of Councilor and what it gives, short enough for a row. */
export function InCouncil({ councilor: { ref, seat, effects }, foundIn, helps }: InCouncilProps) {
  // What was searched or asked for stands in the row, also in a long one.
  const found = foundIn.find((one) => one.ref.key === ref.key)?.lines ?? [];
  const lines = joinAlike(effects);
  const isWanted = (line: EffectLine) => found.includes(line) || isHelping(line, helps);
  const shown = fitsInRow({ effects }) ? lines : lines.filter((line, index) => index < 2 || linesIn(line).some(isWanted));
  const others = lines.length - shown.length;
  return (
    <>
      <div>{seat}</div>
      <LinesInRow effects={shown} helps={helps} />
      {others > 0 && <div className="muted">and {others} more</div>}
    </>
  );
}
