import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { PlaceLink } from "@/app/PlaceLink";
import { setPartOpen, useOpenParts } from "./openParts";
import type { Part } from "./parts";
import styles from "./Part.module.css";

export const PartOfPage = ({ part }: { part: Part }) => (
  <Foldable part={part} className={styles.part}>
    <ContentOf part={part} />
  </Foldable>
);

const ContentOf = ({ part: { content, own } }: { part: Part }) => (
  <>
    {content}
    {own?.map((one) => (
      <Foldable key={one.id} part={one} isOwn className={styles.own}>
        {one.content}
      </Foldable>
    ))}
  </>
);

/** One line, with what is in it, until a reader opens it or goes to a place in it. */
export function FoldedPart({ part }: { part: Part }) {
  const { id, title, count, behind, more, own = [] } = part;
  return (
    <Fold id={id} className={styles.folded}>
      <summary>
        <h2 id={id} tabIndex={-1} className={styles.heading}>
          {title} {count !== undefined && <span>{count}</span>}
        </h2>
        {behind && <span className={styles.behind}>{behind}</span>}
      </summary>
      <div className={styles.inside}>
        {more && <Link to={more.to}>{more.words}</Link>}
        {own.length > 1 && (
          <nav aria-label={`Parts of ${title}`} className={`jumps ${styles.jumps}`}>
            {own.map((one) => (
              <PlaceLink key={one.id} id={one.id}>
                {one.title}
              </PlaceLink>
            ))}
          </nav>
        )}
        <ContentOf part={part} />
      </div>
    </Fold>
  );
}

const Fold = ({ id, className, children }: { id: string; className: string; children: ReactNode }) => (
  <details
    open={useOpenParts().includes(id)}
    onToggle={({ target, currentTarget }) => target === currentTarget && setPartOpen(id, currentTarget.open)}
    className={className}
  >
    {children}
  </details>
);

interface FoldableProps {
  part: Part;
  /** It is a part of another. */
  isOwn?: true;
  className: string;
  children: ReactNode;
}

function Foldable({ part: { id, title, count, more, isFolded }, isOwn, className, children }: FoldableProps) {
  const Level = isOwn ? "h3" : "h2";
  const heading = (
    <Level id={id} tabIndex={-1} className={styles.heading}>
      {title} {count !== undefined && <span>{count}</span>}
    </Level>
  );
  const link = more && <Link to={more.to}>{more.words}</Link>;
  return isFolded ? (
    <Fold id={id} className={className}>
      <summary>{heading}</summary>
      {link}
      {children}
    </Fold>
  ) : (
    <section className={className}>
      <header className={styles.head}>
        {heading}
        {link}
      </header>
      {children}
    </section>
  );
}
