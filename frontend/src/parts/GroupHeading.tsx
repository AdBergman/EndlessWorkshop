import styles from "./GroupHeading.module.css";

/** Over the rows of an Era, or of another kind of things. */
export function GroupHeading({ title, note }: { title: string; note?: string | null }) {
  return (
    <div className={styles.heading}>
      <strong>{title}</strong>
      {note && <span>{note}</span>}
    </div>
  );
}
