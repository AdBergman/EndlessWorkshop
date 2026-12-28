import { Fragment, useEffect, useRef, type ReactNode } from "react";
import { GameText } from "@/game/GameText";
import type { TalkPage } from "@/game/questTypes";
import { Choice, Toolbar, type Option } from "@/parts/Toolbar";
import { isSameSpeaker, type Line } from "./reading";
import { forWhomInWords, speakerInWords } from "./words";
import styles from "./Talk.module.css";

interface ReadAsProps {
  readers: Option[];
  as: string;
  onChange: (as: string) => void;
}

/** Whose pages one sees, where they differ. */
export const ReadAs = ({ readers, as, onChange }: ReadAsProps) =>
  readers.length > 0 && (
    <Toolbar>
      <span aria-hidden="true">Read as:</span>
      <Choice label="Read as" options={readers} value={as} onChange={onChange} />
    </Toolbar>
  );

interface ButtonsProps {
  title: string;
  /** The player gives an answer. Otherwise the game has chosen, and the buttons are smaller. */
  isAnswer: boolean;
  options: ReactNode[];
  pressed?: number;
  onPress: (index: number) => void;
}

/** What is said below them depends on them. */
export function Buttons({ title, isAnswer, options, pressed, onPress }: ButtonsProps) {
  const box = useRef<HTMLElement>(null);
  const isWaiting = useRef(false);
  // The keyboard goes on with the first line that is new. Nothing scrolls: the reader is still at the end of the last one.
  useEffect(() => {
    const first = box.current?.nextElementSibling;
    if (!isWaiting.current || !(first instanceof HTMLElement)) return;
    isWaiting.current = false;
    first.tabIndex = -1;
    first.focus({ preventScroll: true });
  }, [pressed]);
  return (
    <section ref={box} className={isAnswer ? styles.answers : styles.versions} aria-label={title}>
      <p className={isAnswer ? "kicker" : undefined}>{title}</p>
      <div>
        {options.map((option, index) => (
          <button
            key={index}
            aria-pressed={index === pressed}
            onClick={() => {
              if (index === pressed) return;
              isWaiting.current = true;
              onPress(index);
            }}
          >
            {option}
          </button>
        ))}
      </div>
    </section>
  );
}

export const Pages = ({ lines }: { lines: Line[] }) =>
  lines.map(({ page, onlyIf, others }, index) => (
    <Fragment key={index}>
      {page && <Page page={page} onlyIf={onlyIf} last={lines[index - 1]?.page} />}
      {others.length > 0 && (
        <OtherCase>
          {others.map((other, index) => (
            <Fragment key={index}>
              {other.onlyIf && <p className="muted">If {other.onlyIf}:</p>}
              <Page page={other} />
            </Fragment>
          ))}
        </OtherCase>
      )}
    </Fragment>
  ));

export const OtherCase = ({ children }: { children: ReactNode }) => (
  <details className={styles.other}>
    <summary>Said in another case</summary>
    {children}
  </details>
);

/** `last`: the page before it. The name of a speaker stands once, over all that he says in a row. */
function Page({ page, onlyIf, last }: { page: TalkPage; onlyIf?: string; last?: TalkPage }) {
  const { role } = page.by;
  const isNarrator = role === "narrator";
  const forWhom = forWhomInWords(page);
  const goesOn = !!last && isSameSpeaker(last, page);
  const look = [styles.page, isNarrator && styles.narrator, role === "leader" && styles.leader, goesOn && styles.goesOn];
  return (
    <div className={look.filter(Boolean).join(" ")}>
      {(!goesOn || forWhom || onlyIf) && (
        <div className={styles.by}>
          {!goesOn && <strong className={isNarrator ? styles.unseen : undefined}>{speakerInWords(page) ?? "Narrator"}</strong>} {forWhom && <small>{forWhom}</small>}
          {onlyIf && (
            <details>
              <summary>Not always said</summary>
              Only if {onlyIf}.
            </details>
          )}
        </div>
      )}
      <p>
        <GameText text={page.text} />
      </p>
    </div>
  );
}
