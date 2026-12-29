import { use } from "react";
import { isHelping } from "@/game/helpsWith";
import type { CouncilorEffect } from "@/game/heroTypes";
import { joinAlike, linesIn } from "@/game/joinedLines";
import { LinesInRow } from "@/game/LinesInRow";
import type { FoundIn } from "@/game/sentences";
import type { EffectLine, YieldKind } from "@/game/types";
import { TitleIsUnseen } from "@/parts/titleIsUnseen";
import { fitsInRow } from "./words";

interface InCouncilProps {
  councilor: CouncilorEffect;
  foundIn: FoundIn[];
  helps?: YieldKind;
}

/** "Economic: +15 Industry on Capital". The kind of Councilor has no line of its own, or every row would be one line higher. */
export function InCouncil({ councilor: { ref, seat, effects }, foundIn, helps }: InCouncilProps) {
  // What was searched or asked for stands in the row, also in a long one.
  const found = foundIn.find((one) => one.ref.key === ref.key)?.lines ?? [];
  const lines = joinAlike(effects);
  const isWanted = (line: EffectLine) => found.includes(line) || isHelping(line, helps);
  const shown = fitsInRow({ effects }) ? lines : lines.filter((line, index) => index < 2 || linesIn(line).some(isWanted));
  const others = lines.length - shown.length;
  // The title of the column says the other word.
  const kind = use(TitleIsUnseen) ? seat : seat.replace(/ Councilor$/, "");
  const kindFirst = (line: EffectLine) => (line === shown[0] ? { ...line, text: [{ text: `${kind}: ` }, ...line.text] } : line);
  return (
    <>
      {shown.length === 0 && kind}
      <LinesInRow effects={shown} helps={helps} asWritten={kindFirst} />
      {others > 0 && <div className="muted">and {others} more</div>}
    </>
  );
}
