import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { isTyping } from "@/parts/isTyping";
import bar from "@/parts/PickedBar.module.css";
import styles from "./DoneLine.module.css";
import type { Plans } from "./usePlans";

/** What the last action has done to the plan, with the way back. It is always there, because only then a change of it is heard. */
export function DoneLine({ plans: { done, open, undo, forget } }: { plans: Plans }) {
  const line = useRef<HTMLDivElement>(null);
  // The button that was pressed goes away, and the keyboard would start at the top of the page.
  const andStay = (action: (() => void) | undefined) => () => {
    action?.();
    line.current?.focus();
  };
  useEffect(() => {
    if (!done?.canUndo) return;
    const onKey = (event: KeyboardEvent) => {
      // A text has an undo of its own. A choice has none, and the keyboard is there after a plan is deleted.
      if (isTyping(event) && !(event.target instanceof HTMLSelectElement)) return;
      if (event.key.toLowerCase() !== "z" || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const focused = document.activeElement as HTMLElement | null;
      flushSync(undo);
      // A row that moves or goes away loses the keyboard.
      if (document.activeElement !== focused) (focused?.isConnected ? focused : line.current)?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [done, undo]);

  return (
    <div ref={line} role="status" tabIndex={-1} className={done?.words && `${bar.bar} ${styles.line}`}>
      {done?.words && (
        <>
          <span>{done.words}</span>
          {done.offersCheapest && <button onClick={andStay(open?.makeCheapest)}>Cheapest order</button>}
          {done.canUndo && (
            <button title="Also with Ctrl+Z or Cmd+Z" onClick={andStay(undo)}>
              Undo
            </button>
          )}
          <button className="quiet" aria-label="Close this message" onClick={andStay(forget)}>
            ✕
          </button>
        </>
      )}
    </div>
  );
}
