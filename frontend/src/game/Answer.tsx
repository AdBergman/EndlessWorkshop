import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { InsteadOfPage } from "@/parts/InsteadOfPage";
import { TitleLine } from "@/parts/TitleLine";
import { forgetFailed, LoadFailed, SiteUpdated, tryAgain, whenTriedAgain } from "./load";
import styles from "./Answer.module.css";

interface AnswerProps {
  /** What is being loaded, in the words of the page: "units". */
  of: string;
  /** For a page whose title stands in what cannot be shown: a page is never without one. */
  title?: string;
  /** Without it there is no page at all. */
  isWholePage?: true;
  /**
   * Shown instead of "Try again", where a reader has no use for it. The next one who needs the answer asks again. As a
   * function: what stays of use without the answer, with a way to try again. Undefined from it is as without it.
   */
  failed?: ReactNode | ((tryAgain: () => void, error: LoadFailed) => ReactNode);
  children: ReactNode;
}

/** The place around everything that reads an answer: it shows waiting and failing, and the rest of the page goes on. */
export function Answer({ of, title, isWholePage, failed, children }: AnswerProps) {
  const [attempt, setAttempt] = useState(0);
  const isAgain = attempt > 0;
  return (
    <Failure
      key={attempt}
      of={of}
      title={title}
      isWholePage={isWholePage}
      failed={failed}
      onAgain={() => setAttempt(attempt + 1)}
      isAgain={isAgain}
    >
      <Suspense
        fallback={
          isWholePage ? (
            <div className={`page ${styles.wholePage}`}>
              <Loading of={of} />
            </div>
          ) : (
            <>
              {title && <TitleLine title={title} />}
              <Loading of={of} />
            </>
          )
        }
      >
        {isAgain && <GoOn at="h1, h2, h3" />}
        {children}
      </Suspense>
    </Failure>
  );
}

/**
 * Stands before what comes after "Try again". The button is gone, and whoever pressed it goes on at the first heading that
 * comes, or at the one that it stands under. Not whoever is somewhere else by now: only a script brings the keyboard to a
 * heading.
 */
function GoOn({ at }: { at: string }) {
  const here = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const place = here.current;
    const focused = document.activeElement;
    if (!place || !(focused === document.body || focused instanceof HTMLHeadingElement)) return;
    const all = [...document.querySelectorAll<HTMLElement>(at)];
    const isAfter = (one: HTMLElement) => (place.compareDocumentPosition(one) & Node.DOCUMENT_POSITION_FOLLOWING) > 0;
    const coming = all.filter((one) => isAfter(one) && place.parentElement?.contains(one));
    const above = all.filter((one) => !isAfter(one)).reverse();
    // One in a closed fold does not take the focus.
    [...coming, ...above].find((one) => {
      if (one instanceof HTMLHeadingElement) one.tabIndex = -1;
      one.focus();
      return document.activeElement === one;
    });
  }, [at]);
  return <span ref={here} hidden />;
}

/** Stands beside what has failed. The button that is pressed can be that of another failure on the page. */
function NextAttempt({ start }: { start: () => void }) {
  useEffect(() => whenTriedAgain(start), [start]);
  return null;
}

export function Loading({ of }: { of: string }) {
  return (
    <p className={styles.loading} role="status">
      Loading {of}
    </p>
  );
}

interface FailureProps {
  of: string;
  title?: string;
  isWholePage?: true;
  failed?: AnswerProps["failed"];
  /** The reader tries again. */
  onAgain: () => void;
  /** The reader has asked for it more than once. */
  isAgain: boolean;
  children: ReactNode;
}

class Failure extends Component<FailureProps, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch() {
    if (this.props.failed && typeof this.props.failed !== "function") forgetFailed();
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const { of, title, isWholePage, failed, onAgain, isAgain } = this.props;
    const heading = title && <TitleLine title={title} />;
    if (error instanceof LoadFailed) {
      return (
        <>
          {heading}
          {isAgain && <GoOn at="[role=alert] button" />}
          <NextAttempt start={onAgain} />
          {(typeof failed === "function" ? failed(tryAgain, error) : failed) ?? (
            <Failed words={`The ${of} could not be loaded`} isWholePage={isWholePage} wayOn="Try again" onGo={tryAgain} />
          )}
        </>
      );
    }
    const words = error instanceof SiteUpdated ? "The site was updated" : "This page could not be shown";
    return (
      <>
        {heading}
        <Failed words={words} isWholePage={isWholePage} wayOn="Reload" onGo={() => window.location.reload()} />
      </>
    );
  }
}

interface FailedProps {
  words: string;
  isWholePage?: true;
  wayOn: string;
  onGo: () => void;
}

/** One sentence and one way on. */
function Failed({ words, isWholePage, wayOn, onGo }: FailedProps) {
  if (isWholePage) {
    return (
      <InsteadOfPage isAlert title={words}>
        <button className="main-action" onClick={onGo}>
          {wayOn}
        </button>
      </InsteadOfPage>
    );
  }
  return (
    <p className={styles.failed} role="alert">
      {words}. <button onClick={onGo}>{wayOn}</button>
    </p>
  );
}
