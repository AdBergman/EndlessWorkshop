import styles from "./PickedBar.module.css";

interface PickedBarProps {
  count: number;
  onCompare: () => void;
  onClear: () => void;
}

/** On a phone: stays at the lower edge while something is ticked for a comparison. */
export function PickedBar({ count, onCompare, onClear }: PickedBarProps) {
  if (count === 0) return null;
  return (
    <section className={styles.bar} aria-label="Comparison">
      <span aria-live="polite">{count} ticked:</span>
      <button className="main-action" disabled={count < 2} onClick={onCompare}>
        Compare
      </button>
      <button onClick={onClear}>Clear</button>
    </section>
  );
}
