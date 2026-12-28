import type { KindRow } from "@/game/codexTypes";
import { Emblem } from "@/game/Emblem";
import { GameText } from "@/game/GameText";
import { allOfKind, oneOf } from "@/game/kinds";
import { LinesInRow } from "@/game/LinesInRow";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import { saysTheSame } from "../entry/words";
import { SaysNothing } from "../SaysNothing";

export function WhatItDoes({ text, effects = [], brings }: KindRow) {
  // A few have the same words twice, as a text and as lines.
  const isTwice = text && saysTheSame(text, effects);
  if (!text && effects.length === 0 && !brings) return <SaysNothing />;
  return (
    <>
      <LinesInRow effects={effects} />
      {text && !isTwice && (
        <p className={effects.length > 0 ? "muted" : undefined}>
          <GameText text={text} />
        </p>
      )}
      {brings && (
        <p>
          Brings <Names things={brings} />
        </p>
      )}
    </>
  );
}

export function WhereFrom({ faction, from = [], more = 0, origin }: KindRow) {
  // A name alone does not say that it is a quest. They stand in the order of their kinds.
  const kinds = [...new Set(from.map(({ kind }) => kind))];
  const isOne = kinds.length === 1 && from.length + more === 1;
  return (
    <>
      {faction && (
        <div>
          <Emblem faction={faction} />
          <ThingLink thing={faction} />
        </div>
      )}
      {from.length > 0 && (
        <div>
          {kinds.length === 1 && <span className="muted">{isOne ? oneOf(kinds[0]) : allOfKind(kinds[0])}: </span>}
          <Names things={from} />
          {more > 0 && <span className="muted"> and {more} more</span>}
        </div>
      )}
      {origin && <span className="muted">{origin === "nothing" ? "Nothing in the game's files" : "Not known"}</span>}
    </>
  );
}
