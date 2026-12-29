import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { hasReport, setLoadedReport } from "./loadedReport";
import { readReport, type Reading } from "./readReport";

const exampleName = "EL2_EndGame_20260221_090536.json";
const mostBytes = 20 * 1024 * 1024;

export interface Problem {
  words: string;
  /** The browser's own message, for whoever reports it. */
  browserSays?: string;
}

/**
 * Opens a file or the example. The report that is open stays until the new one is read. Whoever comes without one finds the example: it is
 * asked for when the page is there already.
 */
export function useReading() {
  const [problem, setProblem] = useState<Problem>();
  const [isExampleComing, setExampleComing] = useState(false);
  /** How many were read since the page was opened. */
  const [amount, setAmount] = useState(0);
  // Of two that are chosen one after the other the second counts, also when the first is slower.
  const newest = useRef(0);

  /** Then the page says what it is for, without it. */
  const [isExampleMissing, setExampleMissing] = useState(false);
  useEffect(() => {
    if (hasReport()) return;
    const example = loadExample().then(readReport);
    example.then(
      (result) => {
        // A file of the reader's own can have been faster.
        if (hasReport()) return;
        if ("report" in result) setLoadedReport({ fileName: exampleName, report: result.report, you: 0, isExample: true });
        else setExampleMissing(true);
      },
      () => setExampleMissing(true),
    );
  }, []);

  const read = useCallback(async (fileName: string, text: Promise<string>, ifItDoesNotCome: string, isExample?: true) => {
    const mine = ++newest.current;
    const result = await text.then(readReport, (error: Error): Problem => ({ words: ifItDoesNotCome, browserSays: error.message }));
    if (mine !== newest.current) return;
    setExampleComing(false);
    if ("report" in result) {
      // All at once, or the keyboard would go to a button that is gone a moment later.
      flushSync(() => {
        setLoadedReport({ fileName, report: result.report, you: 0, isExample });
        setProblem(undefined);
        setAmount((before) => before + 1);
      });
    } else setProblem("words" in result ? result : problemWith(fileName, result));
  }, []);

  const openFile = useCallback(
    (file: File) => {
      if (file.size > mostBytes) {
        newest.current += 1;
        setExampleComing(false);
        const size = Math.round(file.size / 1024 / 1024);
        return setProblem({ words: `"${file.name}" was not read: it has ${size} MB, and a report has about 1 MB.` });
      }
      // A folder is no file, and says so only now.
      return void read(file.name, file.text(), cannotBeRead(file.name));
    },
    [read],
  );

  const openExample = () => {
    setExampleComing(true);
    void read(exampleName, loadExample(), "The example could not be loaded. Try it again.", true);
  };

  /** The field of the browser. It is always on the page: what comes while a reader looks for the file must not take it away. */
  const field = useRef<HTMLInputElement>(null);
  const choose = () => field.current?.click();

  return { problem, isExampleComing, isExampleMissing, amount, field, choose, openFile, openExample, forgetProblem: () => setProblem(undefined) };
}

export type FileReading = ReturnType<typeof useReading>;

const problemWith = (fileName: string, reading: Exclude<Reading, { report: unknown }>): Problem =>
  reading.problem === "no JSON"
    ? { words: cannotBeRead(fileName), browserSays: reading.browserSays }
    : { words: `"${fileName}" is not a game report. Its name begins with EL2_EndGame_.` };

const cannotBeRead = (name: string) => `"${name}" cannot be read. It is empty, cut off or not a report. Choose it again, or another one.`;

async function loadExample(): Promise<string> {
  const response = await fetch(`/${exampleName}`);
  if (!response.ok) throw new Error(`${response.status}`);
  return response.text();
}

/** A file can be dropped anywhere on the page. Without this the browser would leave the page and show the file. */
export function useDrop(onFile: (file: File) => void): boolean {
  const [isOver, setOver] = useState(false);
  useEffect(() => {
    const hasFile = (event: DragEvent) => event.dataTransfer?.types.includes("Files") ?? false;
    const onOver = (event: DragEvent) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      setOver(true);
    };
    const onLeave = (event: DragEvent) => {
      // Not from one thing on the page to the next.
      if (event.relatedTarget === null) setOver(false);
    };
    const onDrop = (event: DragEvent) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      setOver(false);
      const file = event.dataTransfer?.files[0];
      if (file) onFile(file);
    };
    window.addEventListener("dragenter", onOver);
    window.addEventListener("dragover", onOver);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onOver);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [onFile]);
  return isOver;
}
