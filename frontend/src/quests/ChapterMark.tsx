import styles from "./ChapterMark.module.css";

/** The sign of a chapter: its number in a diamond, as the game and this page have always had it. */
export function ChapterMark({ number }: { number: number }) {
  return (
    <span className={styles.mark}>
      <span>{number}</span>
    </span>
  );
}
