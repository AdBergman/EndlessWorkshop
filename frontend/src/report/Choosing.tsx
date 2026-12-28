import { useLayoutEffect, useRef } from "react";
import type { FileReading } from "./useReading";
import styles from "./ReportPage.module.css";

/** The two ways to open a report, and what is wrong with the last file. */
export function Choosing({ reading: { problem, isExampleComing, openFile, openExample } }: { reading: FileReading }) {
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // Whoever dropped the file goes on here, too.
  useLayoutEffect(() => {
    if (problem) button.current?.focus();
  }, [problem]);
  return (
    <>
      <div className={styles.buttons}>
        {/* The field of the browser itself cannot look like a button and be one for the keyboard. */}
        <button ref={button} className="main-action" onClick={() => input.current?.click()}>
          Choose a file
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={({ target }) => {
            const file = target.files?.[0];
            if (file) openFile(file);
            // Or the same file could not be chosen again.
            target.value = "";
          }}
        />
        <button onClick={openExample}>{isExampleComing ? "Loading the example" : "Load the example"}</button>
        <span className={styles.drop}>or drop the file anywhere on this page</span>
      </div>
      {problem && (
        <div role="alert" className={styles.problem}>
          <p>{problem.words}</p>
          {problem.browserSays && (
            <details>
              <summary>What the browser says</summary>
              <code>{problem.browserSays}</code>
            </details>
          )}
        </div>
      )}
    </>
  );
}

export function StaysHere() {
  return (
    <p>
      <strong>The file stays on your computer.</strong> Your browser reads it; it is not sent to us or to anybody else.
    </p>
  );
}
