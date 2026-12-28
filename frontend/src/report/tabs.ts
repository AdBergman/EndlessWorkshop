import type { MajorFaction } from "@/game/types";
import type { EmpireName } from "./empires";
import type { Report } from "./readReport";

/** What every tab is given. */
export interface TabProps {
  report: Report;
  names: Map<number, EmpireName>;
  /** The number of the empire that the reader played. */
  you: number;
  /** Those of today's game. Empty when they could not be loaded. */
  factions: MajorFaction[];
}

/** You first, then in the order of the report. */
export const inOrder = (names: Map<number, EmpireName>, you: number): [number, EmpireName][] =>
  [...names].sort(([one], [other]) => Number(other === you) - Number(one === you));
