import { Component, Suspense, useState, type ReactNode } from "react";
import { forgetFailed, LoadFailed, SiteUpdated } from "./load";
import styles from "./Answer.module.css";

interface AnswerProps {
  /** What is being loaded, in the words of the page: "units". */
  of: string;
  /**
   * Shown instead of "Try again", where a reader has no use for it. The next one who needs the answer asks again. As a
   * function: what stays of use without the answer, with a way to try again. Undefined from it is as without it.
   */
  failed?: ReactNode | ((tryAgain: () => void, error: LoadFailed) => ReactNode);
  children: ReactNode;
}

/** The place around everything that reads an answer: it shows waiting and failing, and the rest of the page goes on. */
export function Answer({ of, failed, children }: AnswerProps) {
  const [attempt, setAttempt] = useState(0);
  const tryAgain = () => {
    forgetFailed();
    setAttempt(attempt + 1);
  };
  return (
    <Failure key={attempt} of={of} failed={failed} tryAgain={tryAgain}>
      <Suspense fallback={<Loading of={of} />}>{children}</Suspense>
    </Failure>
  );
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
  failed?: AnswerProps["failed"];
  tryAgain: () => void;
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
    if (error instanceof LoadFailed) {
      const { of, failed, tryAgain } = this.props;
      return (typeof failed === "function" ? failed(tryAgain, error) : failed) ?? (
        <p className={styles.failed} role="alert">
          The {of} could not be loaded. <button onClick={tryAgain}>Try again</button>
        </p>
      );
    }
    const words = error instanceof SiteUpdated ? "The site was updated." : "This page could not be shown.";
    return (
      <p className={styles.failed} role="alert">
        {words} <button onClick={() => window.location.reload()}>Reload</button>
      </p>
    );
  }
}
