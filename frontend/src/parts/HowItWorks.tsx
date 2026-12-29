import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import styles from "./HowItWorks.module.css";

interface HowItWorksProps {
  /** What everybody has to know. */
  sentence?: ReactNode;
  /** "How Heroes work". */
  title: string;
  /** The parts of the rest. */
  children?: ReactNode;
  /** At the end of the line, such as buttons that belong to the table. On a phone it has a line of its own above. */
  beside?: ReactNode;
}

interface FoldProps {
  title: string;
  startsOpen?: boolean;
  children: ReactNode;
}

/** What is the same for a whole table: one sentence at most, and on the same line a fold with the rest. */
export function HowItWorks({ sentence, title, children, beside }: HowItWorksProps) {
  return (
    <div className={styles.line}>
      {sentence && <p>{sentence}</p>}
      {children && <Fold title={title}>{children}</Fold>}
      {beside && <div className={styles.beside}>{beside}</div>}
    </div>
  );
}

/** For a line that wraps: the button stays where it is, and what it opens goes under the line. */
export function Fold({ title, startsOpen = false, children }: FoldProps) {
  const [isOpen, setOpen] = useState(startsOpen);
  const id = useId();
  return (
    <>
      <FoldButton opens={id} isOpen={isOpen} onPress={() => setOpen(!isOpen)}>
        {title}
      </FoldButton>
      <div id={id} className={styles.parts} hidden={!isOpen}>
        {children}
      </div>
    </>
  );
}

interface FoldButtonProps {
  /** The id of what it opens. */
  opens: string;
  isOpen: boolean;
  onPress: () => void;
  children: ReactNode;
}

/** Words with the small triangle before them. */
export const FoldButton = ({ opens, isOpen, onPress, children }: FoldButtonProps) => (
  <button className={styles.how} aria-expanded={isOpen} aria-controls={opens} onClick={onPress}>
    {children}
  </button>
);

interface ExplainedProps {
  /** Its name in the address: `?explain=fight` leads to it, from an opened row or from the search. */
  id: string;
  /** "How a fight works". */
  title: string;
  /** Parts. */
  children: ReactNode;
}

/** Under a table, where it takes no room from the rows: what is the same for all of them. Open and in view for whoever is sent there. */
export function Explained({ id, ...rest }: ExplainedProps) {
  const isAskedFor = useAddress().params.get("explain") === id;
  return <UnderTable key={`${isAskedFor}`} isAskedFor={isAskedFor} {...rest} />;
}

function UnderTable({ isAskedFor, title, children }: Omit<ExplainedProps, "id"> & { isAskedFor: boolean }) {
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isAskedFor) return;
    place.current?.querySelector("button")?.focus({ preventScroll: true });
    place.current?.scrollIntoView?.();
  }, [isAskedFor]);
  return (
    <div ref={place} className={styles.explained}>
      <Fold title={title} startsOpen={isAskedFor}>
        {children}
      </Fold>
    </div>
  );
}

/** Right under a table: what its signs and numbers mean, a paragraph each. */
export const Notes = ({ children }: { children: ReactNode }) => <div className={styles.notes}>{children}</div>;

interface PartProps {
  title: string;
  /** Only its title is there at first: not every reader wants it. */
  isFolded?: boolean;
  /** Many short sentences: two columns wide, where there are two. */
  isWide?: boolean;
  children: ReactNode;
}

export function Part({ title, isFolded, isWide, children }: PartProps) {
  const heading = <h2>{title}</h2>;
  return (
    <section className={isWide ? styles.wide : undefined}>
      {isFolded ? (
        <details>
          <summary>{heading}</summary>
          {children}
        </details>
      ) : (
        <>
          {heading}
          {children}
        </>
      )}
    </section>
  );
}

/** Above all the parts: what helps most. */
export const FirstSentence = ({ children }: { children: ReactNode }) => <p className={styles.first}>{children}</p>;

/** Under all the parts. */
export const Proof = () => <p className={`muted ${styles.proof}`}>Read from the game's data, not yet seen in play.</p>;
