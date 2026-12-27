import { useEffect, useRef, useState } from "react";
import { forgetFailed, load } from "@/game/load";
import type { SearchAnswer } from "@/game/types";

/** A letter alone finds nothing, on the server too. */
export const fewestLetters = 2;
const pauseAfterALetter = 80;

export const ask = (question: string) => load<SearchAnswer>(`/search?${new URLSearchParams({ q: question })}`);

interface Shown {
  /** Which question this is the answer to, counted from the first. */
  number: number;
  answer?: SearchAnswer;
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
