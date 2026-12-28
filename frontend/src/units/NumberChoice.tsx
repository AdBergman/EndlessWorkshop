import styles from "./NumberChoice.module.css";

interface NumberChoiceProps {
  /** The word before the numbers. */
  label: string;
  numbers: number[];
  chosen: number;
  onChoose: (number: number) => void;
}

/** One number for the whole table. */
export function NumberChoice({ label, numbers, chosen, onChoose }: NumberChoiceProps) {
  return (
    <div role="group" aria-label={label} className={styles.choice}>
      <span aria-hidden="true">{label}</span>
      {numbers.map((number) => (
        <button key={number} aria-pressed={number === chosen} onClick={() => onChoose(number)}>
          {number}
        </button>
      ))}
    </div>
  );
}

interface LevelChoiceProps {
  levels: number[];
  chosen: number;
  onChoose: (level: number) => void;
}

/** The level of veterancy that all fight values are those of. 0: none. */
export function LevelChoice({ levels, chosen, onChoose }: LevelChoiceProps) {
  if (levels.length === 0) return null;
  return (
    // A level above 0 has changed the whole table.
    <div className={chosen > 0 ? styles.changed : undefined}>
      <NumberChoice label="Veterancy" numbers={[0, ...levels]} chosen={chosen} onChoose={onChoose} />
    </div>
  );
}
