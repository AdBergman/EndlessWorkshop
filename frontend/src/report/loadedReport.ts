import { useSyncExternalStore } from "react";
import { keepForReload, keptBefore } from "@/parts/forReload";
import { reportIn, type Report } from "./readReport";

/** The report that a reader has open. It is in this window only: nothing of it is sent, and nothing stays when the window is closed. */
export interface LoadedReport {
  fileName: string;
  report: Report;
  /** The number of the empire that the reader played. */
  you: number;
}

interface Kept {
  fileName: string;
  raw: unknown;
  you: number;
}

let loaded = afterReload();
const listeners = new Set<() => void>();

// Here and not in the page: somebody can go on to another page, load that one again, and come back.
keepForReload("report", (): Kept | null => loaded && { fileName: loaded.fileName, raw: loaded.report.raw, you: loaded.you });

function afterReload(): LoadedReport | null {
  const kept = keptBefore<Kept>("report");
  const report = kept && reportIn(kept.raw);
  return kept && report ? { fileName: kept.fileName, report, you: kept.you } : null;
}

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
