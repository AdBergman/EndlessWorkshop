import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { phone, useMedia } from "@/parts/useMedia";
import type { Part } from "./parts";
import styles from "./Part.module.css";

export const PartOfPage = ({ part }: { part: Part }) => (
  <Foldable part={part} className={styles.part}>
    {part.content}
    {part.own?.map((own) => (
      <Foldable key={own.id} part={own} isOwn className={styles.own}>
        {own.content}
      </Foldable>
    ))}
  </Foldable>
);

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
