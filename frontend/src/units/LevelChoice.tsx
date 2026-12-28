import styles from "./LevelChoice.module.css";

interface LevelChoiceProps {
  levels: number[];
  chosen: number;
  onChoose: (level: number) => void;
}

/** The level of veterancy that all fight values are those of. 0: none. */
export function LevelChoice({ levels, chosen, onChoose }: LevelChoiceProps) {
  if (levels.length === 0) return null;
  return (
    <div role="group" aria-label="Veterancy level" className={styles.veterancy}>
      <span aria-hidden="true">Veterancy</span>
      {[0, ...levels].map((level) => (
        <button key={level} aria-pressed={level === chosen} onClick={() => onChoose(level)}>
          {level}
        </button>
      ))}
    </div>
  );
}
