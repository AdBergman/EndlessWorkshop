import { useId, useState, type ReactNode } from "react";
import styles from "./HowItWorks.module.css";

interface HowItWorksProps {
  /** What everybody has to know. */
  sentence?: ReactNode;
  /** "How Heroes work". */
  title: string;
  /** The parts of the rest. */
  children?: ReactNode;
  startsOpen?: boolean;
  /** At the end of the line, such as buttons that belong to the table. On a phone it has a line of its own above. */
  beside?: ReactNode;
}

interface FoldProps {
  title: string;
  startsOpen?: boolean;
  children: ReactNode;
}

/** What is the same for a whole table: one sentence at most, and on the same line a fold with the rest. */
export function HowItWorks({ sentence, title, children, startsOpen, beside }: HowItWorksProps) {
  return (
    <div className={styles.line}>
      {sentence && <p>{sentence}</p>}
      {children && (
        <Fold title={title} startsOpen={startsOpen}>
          {children}
        </Fold>
      )}
      {beside && <div className={styles.beside}>{beside}</div>}
    </div>
  );
}

/** For a line that wraps: the button stays where it is, and what it opens goes under the line. It is not drawn before somebody opens it. */
export function Fold({ title, startsOpen = false, children }: FoldProps) {
  /** Undefined until it was open once. */
  const [isOpen, setOpen] = useState<boolean | undefined>(startsOpen || undefined);
  const id = useId();
  return (
    <>
      <button className={styles.how} aria-expanded={!!isOpen} aria-controls={id} onClick={() => setOpen(!isOpen)}>
        {title}
      </button>
      <div id={id} className={`fold ${styles.parts}`} hidden={!isOpen}>
        {isOpen !== undefined && children}
      </div>
    </>
  );
}

interface PartProps {
  title: string;
  /** Only its title is there at first: not every reader wants it. */
  isFolded?: boolean;
  /** Many short sentences: two columns wide, where there are two. */
  isWide?: boolean;
  children: ReactNode;
}

export function Part({ title, isFolded, isWide, children }: PartProps) {
  const heading = <h2 className="kicker">{title}</h2>;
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
