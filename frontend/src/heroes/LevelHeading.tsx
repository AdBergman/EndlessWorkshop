import styles from "./LevelHeading.module.css";
import { levelInWords } from "./words";

/** The level of a hero that opens the skills under it. */
export function LevelHeading({ level }: { level: number }) {
  return (
    <>
      <span className={styles.level}>{levelInWords(level)}</span>
      {level > 0 && <small className={styles.note}> The game's window counts Hero Points spent instead</small>}
    </>
  );
}
