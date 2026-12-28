import { useRef } from "react";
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
  return (
    <div ref={line} role="status" tabIndex={-1} className={done && `${bar.bar} ${styles.line}`}>
      {done && (
        <>
          <span>{done.words}</span>
          {done.offersCheapest && <button onClick={andStay(open?.makeCheapest)}>Cheapest order</button>}
          {done.canUndo && <button onClick={andStay(undo)}>Undo</button>}
          <button className="quiet" aria-label="Close this message" onClick={andStay(forget)}>
            ✕
          </button>
        </>
      )}
    </div>
  );
}
