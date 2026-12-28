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

/** For a line that wraps: the button stays where it is, and what it opens goes under the line. */
export function Fold({ title, startsOpen = false, children }: FoldProps) {
  const [isOpen, setOpen] = useState(startsOpen);
  const id = useId();
  return (
    <>
      <button className={styles.how} aria-expanded={isOpen} aria-controls={id} onClick={() => setOpen(!isOpen)}>
        {title}
      </button>
      <div id={id} className={`fold ${styles.parts}`} hidden={!isOpen}>
        {children}
      </div>
    </>
  );
}

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="kicker">{title}</h2>
      {children}
    </section>
  );
}
