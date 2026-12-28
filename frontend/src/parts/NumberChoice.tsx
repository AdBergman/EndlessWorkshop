import styles from "./NumberChoice.module.css";

interface NumberChoiceProps {
  /** The word before the numbers. */
  label: string;
  numbers: number[];
  chosen?: number;
  /** The chosen one has changed the whole table: it is filled. */
  hasChanged?: boolean;
  onChoose: (number: number) => void;
}

/** One number for a whole table. */
export function NumberChoice({ label, numbers, chosen, hasChanged, onChoose }: NumberChoiceProps) {
  return (
    <div role="group" aria-label={label} className={`${styles.choice} ${hasChanged ? styles.changed : ""}`}>
      <span aria-hidden="true">{label}</span>
      {numbers.map((number) => (
        <button key={number} aria-pressed={number === chosen} onClick={() => onChoose(number)}>
          {number}
        </button>
      ))}
    </div>
  );
}
