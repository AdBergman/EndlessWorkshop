import { Link } from "react-router-dom";
import type { Part } from "./parts";
import styles from "./Part.module.css";

export const PartOfPage = ({ part }: { part: Part }) => (
  <section className={styles.part}>
    <header className={styles.head}>
      <Heading part={part} />
      {part.more && <Link to={part.more.to}>{part.more.words}</Link>}
    </header>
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

function Heading({ part: { id, title, count }, isOwn }: { part: Omit<Part, "content">; isOwn?: true }) {
  const Level = isOwn ? "h3" : "h2";
  return (
    <Level id={id} tabIndex={-1} className={styles.heading}>
      {title} {count !== undefined && <span>{count}</span>}
    </Level>
  );
}
