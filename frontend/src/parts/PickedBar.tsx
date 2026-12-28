import { thenToCount } from "./thenToCount";
import styles from "./PickedBar.module.css";

interface PickedBarProps {
  count: number;
  /** No more can be ticked. */
  isFull: boolean;
  onCompare: () => void;
  onClear: () => void;
}

/** On a phone: stays at the lower edge while something is ticked for a comparison. */
export function PickedBar({ count, isFull, onCompare, onClear }: PickedBarProps) {
  if (count === 0) return null;
  return (
    <section className={styles.bar} aria-label="Comparison">
      <span aria-live="polite">{isFull ? `${count} is the most, so the other boxes are grey` : `${count} ticked:`}</span>
      <button className="main-action" disabled={count < 2} onClick={onCompare}>
        Compare
      </button>
      <button onClick={() => thenToCount(onClear)}>{isFull ? "Begin anew" : "Clear"}</button>
    </section>
  );
}
