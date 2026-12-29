import { useEffect, useRef, useState } from "react";
import { forgetFailed, load } from "@/game/load";
import type { Named } from "@/game/named";
import type { allFound } from "@/game/search/allFound";
import type { SearchAnswer } from "@/game/types";

/** A letter alone finds nothing, on the server too. */
export const fewestLetters = 2;
const pauseAfterALetter = 80;

/** What was found for the question `q`. The faction that a reader plays changes where it leads. */
interface Answered {
  q: string;
  foundFor: (mine?: Named) => ReturnType<typeof allFound>;
}

/** The pages of the site and all that they answer to are many words. They come when the search is opened, and not with every page. */
const loadList = () => import("@/game/search/allFound");
export const prepareSearch = () => void loadList().catch(() => undefined); // Whoever asks hears of it.

export async function ask(question: string): Promise<Answered> {
  const answer = await load<SearchAnswer>(`/search?${new URLSearchParams({ q: question })}`);
  const { allFound } = await loadList();
  return { q: answer.q, foundFor: (mine) => allFound(answer, mine) };
}

interface Shown {
  /** Which question this is the answer to, counted from the first. */
  number: number;
  answer?: Answered;
  error?: unknown;
}

/**
 * The newest answer that has arrived. While a player types it is often the answer to fewer letters: its `q` says so.
 * No question is taken back, because on a slow line its answer is the first thing to see.
 */
export function useSearch(question: string) {
  const [{ answer, error }, setShown] = useState<Shown>({ number: 0 });
  const [attempt, setAttempt] = useState(0);
  const asked = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const number = ++asked.current;
      // Answers can overtake each other. An old one never replaces a newer one.
      const show = (next: Omit<Shown, "number">) => setShown((now) => (number > now.number ? { number, ...next } : now));
      if (question.length < fewestLetters) return show({});
      ask(question).then(
        (answer) => show({ answer }),
        (error: unknown) => {
          forgetFailed();
          show({ error });
        },
      );
    }, pauseAfterALetter);
    return () => window.clearTimeout(timer);
  }, [question, attempt]);

  return { answer, error, tryAgain: () => setAttempt(attempt + 1) };
}
