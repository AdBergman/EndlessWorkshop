import { useEffect, useState } from "react";
import { useExtraOrFailure } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { allFound } from "@/game/search/allFound";
import type { SearchAnswer } from "@/game/types";
import { searchPath, type Asked } from "./asked";

const pauseAfterALetter = 80;

export type SearchHits = ReturnType<typeof useHits>;

/**
 * What the server finds, a moment after the last letter. Until then the answer to the words before stays, so that the list does not
 * vanish with every letter.
 */
export function useHits(asked: Asked) {
  const { question } = asked;
  const [{ faction: mine }] = useMyGame();
  const [q, setQ] = useState(question);
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(question), pauseAfterALetter);
    return () => window.clearTimeout(timer);
  }, [question]);
  const path = question ? searchPath({ ...asked, question: q }) : undefined;
  const { answer: come, hasFailed } = useExtraOrFailure<SearchAnswer>(path);
  const [last, setLast] = useState<SearchAnswer>();
  if (come && come !== last) setLast(come);
  const answer = hasFailed || !question ? undefined : (come ?? last);
  return {
    path,
    hasFailed,
    answer,
    found: answer && allFound(answer, mine, !!asked.list),
    /** The rows are still those of the words before. */
    isOld: !come || q !== question,
  };
}
