import type { MajorFaction } from "@/game/types";
import type { EmpireName } from "./empires";
import type { LoadedReport } from "./loadedReport";
import type { FrameNeeds } from "./ReportFrame";
import type { Report } from "./readReport";

/** The parts beside the first one, as they stand in the address. The lines over the turns were one, too: they are in the first now. */
export const views = [
  { id: "technologies", name: "Technologies" },
  { id: "cities", name: "Cities" },
] as const;

export const viewAt = (params: URLSearchParams) => views.find(({ id }) => id === params.get("view"))?.id;

/** What every part is given. */
export interface TabProps {
  report: Report;
  names: Map<number, EmpireName>;
  /** The number of the empire that the reader played. */
  you: number;
  /** Those of today's game. Empty when they could not be loaded. */
  factions: MajorFaction[];
  frame: FrameNeeds & { loaded: LoadedReport };
}

/** You first, then in the order of the report. */
export const inOrder = (names: Map<number, EmpireName>, you: number): [number, EmpireName][] =>
  [...names].sort(([one], [other]) => Number(other === you) - Number(one === you));
