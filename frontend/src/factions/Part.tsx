import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { PlaceLink } from "@/app/PlaceLink";
import { phone, useMedia } from "@/parts/useMedia";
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

/** Who opens the heroes of one faction finds those of the next open too, and all of it as it was on the way back from another page. */
const opened = new Set<string>();
export const closeAllParts = () => opened.clear();

/** One line, with what is in it, until a reader opens it or goes to a place in it. */
export function FoldedPart({ part }: { part: Part }) {
  const { id, title, count, behind, more, own = [] } = part;
  const [isOpen, setOpen] = useState(() => opened.has(id));
  const keep = (isNowOpen: boolean) => {
    if (isNowOpen) opened.add(id);
    else opened.delete(id);
    setOpen(isNowOpen);
  };
  return (
    <details open={isOpen} onToggle={({ target, currentTarget }) => target === currentTarget && keep(currentTarget.open)} className={styles.folded}>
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
    </details>
  );
}

interface FoldableProps {
  part: Part;
  /** It is a part of another. */
  isOwn?: true;
  className: string;
  children: ReactNode;
}

function Foldable({ part: { id, title, count, more, isFolded }, isOwn, className, children }: FoldableProps) {
  const isPhone = useMedia(phone);
  const Level = isOwn ? "h3" : "h2";
  const heading = (
    <Level id={id} tabIndex={-1} className={styles.heading}>
      {title} {count !== undefined && <span>{count}</span>}
    </Level>
  );
  const link = more && <Link to={more.to}>{more.words}</Link>;
  return isFolded === true || (isFolded && isPhone) ? (
    <details className={className}>
      <summary>{heading}</summary>
      {link}
      {children}
    </details>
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
