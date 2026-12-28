import type { EffectRow } from "@/game/codexTypes";
import { LinesInRow } from "@/game/LinesInRow";
import { SaysNothing } from "../SaysNothing";
import { linesOf } from "./effectList";

export function WhatItDoes({ row }: { row: EffectRow }) {
  const lines = linesOf(row);
  if (lines.length === 0 && !row.never) return <SaysNothing onlyADraft={row.onlyADraft} />;
  return <LinesInRow effects={lines} never={row.never} />;
}
