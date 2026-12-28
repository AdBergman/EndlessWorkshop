import type { Part } from "./parts";
import styles from "./Part.module.css";

export function PartOfPage({ part }: { part: Part }) {
  return (
    <section className={styles.part}>
      {!part.hasOwnHeading && <Heading part={part} />}
      {part.content}
      {part.own?.map((own) =>
        own.isFolded ? (
          <details key={own.id} className={styles.own}>
            <summary>
              <Heading part={own} isOwn />
            </summary>
            {own.content}
          </details>
        ) : (
          <section key={own.id} className={styles.own}>
            <Heading part={own} isOwn />
            {own.content}
          </section>
        ),
      )}
    </section>
  );
}

export function Heading({ part: { id, title, count }, isOwn }: { part: Omit<Part, "content">; isOwn?: true }) {
  const Level = isOwn ? "h3" : "h2";
  return (
    <Level id={id} tabIndex={-1} className={isOwn ? styles.ownHeading : styles.heading}>
      {title} {count !== undefined && <span className="muted">{count}</span>}
    </Level>
  );
}
