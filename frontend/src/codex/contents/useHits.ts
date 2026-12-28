import { useEffect, useState } from "react";
import { useExtraOrFailure } from "@/game/load";
import type { ListKind, SearchAnswer } from "@/game/types";

const pauseAfterALetter = 80;
/** So many are drawn at once. */
const first = 100;
/** So many the server gives at most. */
export const most = 500;

interface Asked {
  /** Empty for the whole list of the kinds. */
  question: string;
  kinds?: ListKind[];
  /** Also those after the first hundred. */
  isAll: boolean;
}

/**
 * What the server finds, a moment after the last letter. Until then the answer to the words before stays, so that the list does not
 * vanish with every letter.
 */
export function useHits({ question, kinds, isAll }: Asked) {
  const [q, setQ] = useState(question);
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(question), pauseAfterALetter);
    return () => window.clearTimeout(timer);
  }, [question]);

  const params = new URLSearchParams({ ...(q && { q }), ...(kinds && { kind: kinds.join(",") }), most: `${q && !isAll ? first : most}` });
  // Between two letters there can be neither words nor a kind to ask for.
  const path = q || kinds ? `/search?${params}` : undefined;
  const { answer, hasFailed } = useExtraOrFailure<SearchAnswer>(path);
  const [last, setLast] = useState<SearchAnswer>();
  if (answer && answer !== last) setLast(answer);
  return { path, hasFailed, answer: hasFailed ? undefined : (answer ?? last), isOld: !answer || q !== question };
}
