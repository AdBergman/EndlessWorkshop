import { useLayoutEffect, useRef, useState } from "react";
import { keepsFocus } from "@/parts/keepsFocus";
import type { FileReading } from "./useReading";
import styles from "./ReportPage.module.css";

interface NeedsReading {
  reading: FileReading;
}

/** The two ways to open a report, and what is wrong with the last file. */
export function Choosing({ reading }: NeedsReading) {
  return (
    <>
      <div className={styles.buttons}>
        <ChooseFile reading={reading} />
        <button onClick={reading.openExample}>{reading.isExampleComing ? "Loading the example" : "Load the example"}</button>
        <OrDrop what="the file" />
      </div>
      <WhatIsWrong reading={reading} />
    </>
  );
}

/** The field of the browser itself cannot look like a button and be one for the keyboard. */
export function ChooseFile({ reading: { problem, choose } }: NeedsReading) {
  const button = useRef<HTMLButtonElement>(null);
  // The example can come while the keyboard is on it.
  const [keep] = useState(() => keepsFocus("choose"));
  // Whoever dropped the file goes on here, too.
  useLayoutEffect(() => {
    if (problem) button.current?.focus();
  }, [problem]);
  return (
    <button
      ref={(element) => {
        button.current = element;
        keep(element);
      }}
      className="main-action"
      onClick={choose}
    >
      Choose a file
    </button>
  );
}

export const OrDrop = ({ what }: { what: string }) => <span className={styles.drop}>or drop {what} anywhere on this page</span>;

export function WhatIsWrong({ reading: { problem } }: NeedsReading) {
  return (
    problem && (
      <div role="alert" className={styles.problem}>
        <p>{problem.words}</p>
        {problem.browserSays && (
          <details>
            <summary>What the browser says</summary>
            <code>{problem.browserSays}</code>
          </details>
        )}
      </div>
    )
  );
}
