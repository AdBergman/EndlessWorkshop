import { useEffect, useState } from "react";
import { useExtraOrFailure } from "@/game/load";
import type { QuestSearchAnswer } from "@/game/questSearchTypes";

/** A letter alone finds nothing, on the server too. */
const fewestLetters = 2;
const pauseAfterALetter = 200;
/** More than there are quests or events. */
const all = "500";

/**
 * What the server finds for these words, a moment after the last letter. Until then it is the answer to the words before, so
 * that the list does not vanish with every letter. Only the best of them, unless `isAll`.
 */
export function useQuestSearch(typed: string, faction: string | undefined, isAll: boolean) {
  const question = typed.trim();
  const isSearching = question.length >= fewestLetters;
  const [asked, setAsked] = useState(question);
  useEffect(() => {
    const timer = window.setTimeout(() => setAsked(question), pauseAfterALetter);
    return () => window.clearTimeout(timer);
  }, [question]);

  const query = new URLSearchParams({ q: asked, ...(faction && { faction }), ...(isAll && { most: all }) });
  const path = isSearching && asked.length >= fewestLetters ? `/search/quests?${query}` : undefined;
  const { answer, hasFailed } = useExtraOrFailure<QuestSearchAnswer>(path);
  const [last, setLast] = useState<QuestSearchAnswer>();
  const next = isSearching ? (answer ?? last) : undefined;
  if (next !== last) setLast(next);
  return { isSearching, path, found: hasFailed ? undefined : next, hasFailed };
}
