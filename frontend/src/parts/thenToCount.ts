import { flushSync } from "react-dom";

/** For the words that say how much was found. Only a script brings the keyboard there, not the Tab key. */
export const countPlace = { id: "count", tabIndex: -1 } as const;

/** For a button that is gone once it is pressed: the keyboard goes on at the count, and a screen reader says the new one. */
export function thenToCount(change: () => void) {
  flushSync(change);
  // Who sees the page stays where the button was.
  document.getElementById(countPlace.id)?.focus({ preventScroll: true });
}
