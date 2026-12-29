import type { ReactNode } from "react";

/** A part of an entry. The list "On this page" is made of the same parts, so it cannot name one that is not there. */
export interface Part {
  /** Its place in the address: "#traits". */
  id: string;
  title: string;
  count?: number;
  /** What is in it, for who has not opened it yet: "Legionary, Sentinel, Archer". */
  behind?: string;
  /** Where all pages of this kind are, such as the units of the faction with their prices. */
  more?: { to: string; words: string };
  content: ReactNode;
  /** Parts of this part. */
  own?: Part[];
  /** At the right of the part before it, where the window has room for both. */
  isBeside?: true;
  /** Closed until a reader opens it, or goes there. On a phone also what is long and stands on a page of its own as well. */
  isFolded?: true | "onPhone";
}

/** Every part and their parts, in the order of the page. */
export const withOwn = (parts: Part[]) => parts.flatMap((part) => [part, ...(part.own ?? [])]);

/** The parts line by line, each with the one that stands beside it. */
export const inLines = (parts: Part[]): [part: Part, beside?: Part][] =>
  parts.flatMap((part, index) => (part.isBeside ? [] : [[part, parts.at(index + 1)?.isBeside ? parts[index + 1] : undefined]]));

/** The part that has a place of the address in it. */
export function partAt(parts: Part[], id: string): Part | undefined {
  // Places inside of what the parts show, which older links lead to.
  const inside: Record<string, string> = { lore: "story", actions: "systems", affinity: "systems" };
  return parts.find((part) => withOwn([part]).some((one) => one.id === id)) ?? parts.find((part) => part.id === inside[id]);
}

/** Its place on the page. Most factions that have one have only one. */
export const gaugePlace = (index: number) => (index > 0 ? `gauge-${index + 1}` : "gauge");
