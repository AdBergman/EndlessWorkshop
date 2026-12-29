import { useEffect, useEffectEvent, useState } from "react";
import { takeBack } from "@/game/plan/takeBack";
import type { Plans } from "@/game/plan/usePlans";
import styles from "./PlanMessage.module.css";

/** So long everybody has time to press Undo, and longer texts have the time that it takes to read them. */
const timeFor = (words: string) => Math.max(8000, words.length * 90);

/**
 * What nobody would see otherwise: that a row is gone, or what could not be added. Everything else says the button that was pressed. It lies
 * over the head of the table for a few seconds, so nothing moves and nothing that can be pressed is under it.
 */
export function PlanMessage({ plans }: { plans: Plans }) {
  const { done } = plans;
  return <div className={styles.place}>{done?.isShown && <Message plans={plans} words={done.words} />}</div>;
}

function Message({ plans, words }: { plans: Plans; words: string }) {
  const { done } = plans;
  const [isPointedAt, setPointedAt] = useState(false);
  const [isFocused, setFocused] = useState(false);
  const isHeld = isPointedAt || isFocused;
  // Ctrl+Z goes on working.
  const forget = useEffectEvent(() => plans.forget());
  useEffect(() => {
    if (isHeld) return;
    const timer = setTimeout(forget, timeFor(words));
    return () => clearTimeout(timer);
  }, [done, words, isHeld]);
  return (
    <div
      className={styles.message}
      onPointerEnter={() => setPointedAt(true)}
      onPointerLeave={() => setPointedAt(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <span>{words}</span>
      {done?.canUndo && (
        <button title="Also with Ctrl+Z or Cmd+Z" onClick={() => takeBack(plans)}>
          Undo
        </button>
      )}
    </div>
  );
}
