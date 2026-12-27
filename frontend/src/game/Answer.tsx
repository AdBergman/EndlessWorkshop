import { Component, Suspense, useState, type ReactNode } from "react";
import { forgetFailed, LoadFailed, SiteUpdated } from "./load";
import styles from "./Answer.module.css";

interface AnswerProps {
  /** What is being loaded, in the words of the page: "units". */
  of: string;
  /** Shown while loading. Without it: a quiet line that appears after a moment. */
  waiting?: ReactNode;
  children: ReactNode;
}

/** The place around everything that reads an answer: it shows waiting and failing, and the rest of the page goes on. */
export function Answer({ of, waiting, children }: AnswerProps) {
  const [attempt, setAttempt] = useState(0);
  const tryAgain = () => {
    forgetFailed();
    setAttempt(attempt + 1);
  };
  return (
    <Failure key={attempt} of={of} tryAgain={tryAgain}>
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
  tryAgain: () => void;
  children: ReactNode;
}

class Failure extends Component<FailureProps, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (error instanceof LoadFailed) {
      return (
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
