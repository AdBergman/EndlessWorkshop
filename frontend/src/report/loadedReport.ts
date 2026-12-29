import { useSyncExternalStore } from "react";
import { keepForReload, keptBefore } from "@/parts/forReload";
import { reportIn, type Report } from "./readReport";

/** The report that a reader has open. It is in this window only: nothing of it is sent, and nothing stays when the window is closed. */
export interface LoadedReport {
  fileName: string;
  report: Report;
  /** The number of the empire that the reader played. */
  you: number;
  /** Ours, for who has no file or wants to see what one gives. */
  isExample?: boolean;
}

interface Kept extends Omit<LoadedReport, "report"> {
  raw: unknown;
}

let loaded = afterReload();
const listeners = new Set<() => void>();

// Here and not in the page: somebody can go on to another page, load that one again, and come back.
keepForReload("report", (): Kept | null => {
  if (!loaded) return null;
  const { report, ...rest } = loaded;
  return { ...rest, raw: report.raw };
});

function afterReload(): LoadedReport | null {
  const kept = keptBefore<Kept>("report");
  if (!kept) return null;
  const { raw, ...rest } = kept;
  const report = reportIn(raw);
  return report ? { ...rest, report } : null;
}

export const hasReport = () => loaded !== null;

export const useLoadedReport = (): LoadedReport | null =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => loaded,
  );

export function setLoadedReport(next: LoadedReport | null) {
  loaded = next;
  listeners.forEach((listener) => listener());
}
