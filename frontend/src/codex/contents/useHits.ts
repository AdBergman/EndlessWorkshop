import { useEffect, useState } from "react";
import { useExtraOrFailure } from "@/game/load";
import type { SearchAnswer } from "@/game/types";
import { searchPath, type Asked } from "./asked";

const pauseAfterALetter = 80;

/**
 * What the server finds, a moment after the last letter. Until then the answer to the words before stays, so that the list does not
 * vanish with every letter.
 */
export function useHits(asked: Asked) {
  const { question } = asked;
  const [q, setQ] = useState(question);
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(question), pauseAfterALetter);
    return () => window.clearTimeout(timer);
  }, [question]);

  const path = searchPath({ ...asked, question: q });
  const { answer, hasFailed } = useExtraOrFailure<SearchAnswer>(path);
  const [last, setLast] = useState<SearchAnswer>();
  if (answer && answer !== last) setLast(answer);
  return { path, hasFailed, answer: hasFailed ? undefined : (answer ?? last), isOld: !answer || q !== question };
}
