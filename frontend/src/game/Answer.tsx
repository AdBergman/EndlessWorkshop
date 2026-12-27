import { Component, Suspense, useState, type ReactNode } from "react";
import { forgetFailed, LoadFailed, SiteUpdated } from "./load";
import styles from "./Answer.module.css";

interface AnswerProps {
  /** What is being loaded, in the words of the page: "units". */
  of: string;
  /** Shown while loading. Without it: a quiet line that appears after a moment. */
  waiting?: ReactNode;
  /** Shown instead of "Try again", where a reader has no use for it. The next one who needs the answer asks again. */
  failed?: ReactNode;
  children: ReactNode;
}

/** The place around everything that reads an answer: it shows waiting and failing, and the rest of the page goes on. */
export function Answer({ of, waiting, failed, children }: AnswerProps) {
  const [attempt, setAttempt] = useState(0);
  const tryAgain = () => {
    forgetFailed();
    setAttempt(attempt + 1);
  };
  return (
    <Failure key={attempt} of={of} failed={failed} tryAgain={tryAgain}>
      <Suspense fallback={waiting ?? <Loading of={of} />}>{children}</Suspense>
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
  failed?: ReactNode;
  tryAgain: () => void;
  children: ReactNode;
}

class Failure extends Component<FailureProps, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch() {
    if (this.props.failed) forgetFailed();
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (error instanceof LoadFailed) {
      return this.props.failed ?? (
        <p className={styles.failed} role="alert">
          The {this.props.of} could not be loaded. <button onClick={this.props.tryAgain}>Try again</button>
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
