import { flushSync } from "react-dom";
import { countPlace } from "@/parts/thenToCount";
import type { Plans } from "./usePlans";

/** Takes the last action back. The keyboard stays where it is, or goes on at the row that has come back. */
export function takeBack({ done, undo }: Plans) {
  const focused = document.activeElement as HTMLElement | null;
  flushSync(undo);
  // A row that moves loses the keyboard, and the button of a message is gone.
  if (document.activeElement === focused) return;
  if (focused?.isConnected) return focused.focus();
  const row = document.getElementById(`name-${done?.gone}`);
  if (row) row.focus();
  else document.getElementById(countPlace.id)?.focus({ preventScroll: true });
}
