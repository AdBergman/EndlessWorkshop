import type { KindRow } from "@/game/codexTypes";
import { Emblem } from "@/game/Emblem";
import { GameText } from "@/game/GameText";
import { allOfKind, oneOf } from "@/game/kinds";
import { LinesInRow } from "@/game/LinesInRow";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { EffectLine } from "@/game/types";
import { saysTheSame } from "../entry/words";
import { SaysNothing } from "../SaysNothing";
import { whoseIs } from "./kindFilters";
import { withoutShared } from "./sharedLines";

interface WhatItDoesProps extends KindRow {
  /** What every row says, and so stands once over the table. Who takes the table along still gets it with each row. */
  shared: EffectLine[];
}

export function WhatItDoes({ ref, text, effects: all = [], brings, shared }: WhatItDoesProps) {
  const effects = withoutShared(all, shared);
  // A few have the same words twice, as a text and as lines.
  const isTwice = text && saysTheSame(text, effects);
  if (!text && effects.length === 0 && !brings) return <SaysNothing />;
  return (
    <>
      <LinesInRow effects={effects} />
      {shared.length > 0 && (
        <div hidden>
          <LinesInRow effects={shared} />
        </div>
      )}
      {text && !isTwice && (
        <p className={effects.length > 0 ? "muted" : undefined}>
          <GameText text={text} />
        </p>
      )}
      {brings && (
        <p>
          {ref.kind === "eraEffect" ? "Unlocks" : "Gives"} <Names things={brings} />
        </p>
      )}
    </>
  );
}

export function WhereFrom({ from = [], more = 0, ...row }: KindRow) {
  // A name alone does not say that it is a quest. They stand in the order of their kinds.
  const kinds = [...new Set(from.map(({ kind }) => kind))];
  const isOne = kinds.length === 1 && from.length + more === 1;
  return (
    <>
      {whoseIs(row).map((faction) => (
        <div key={faction.key}>
          <Emblem faction={faction} />
          <ThingLink thing={faction} />
        </div>
      ))}
      {from.length > 0 && (
        <div>
          {kinds.length === 1 && <span className="muted">{isOne ? oneOf(kinds[0]) : allOfKind(kinds[0])}: </span>}
          <Names things={from} />
          {more > 0 && <span className="muted"> and {more} more</span>}
        </div>
      )}
    </>
  );
}
