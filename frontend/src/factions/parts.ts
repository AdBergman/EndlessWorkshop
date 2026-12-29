import type { ReactNode } from "react";

/** A part of an entry. The list "On this page" is made of the same parts, so it cannot name one that is not there. */
export interface Part {
  /** Its place in the address: "#traits". */
  id: string;
  title: string;
  count?: number;
  /** It can be one line that opens, and this says what is in it: "Legionary, Sentinel, Archer". */
  behind?: string;
  /** Where all pages of this kind are, such as the units of the faction with their prices. */
  more?: { to: string; words: string };
  content: ReactNode;
  /** Parts of this part. */
  own?: Part[];
  /** Closed until a reader opens it, or goes there. On a phone also what is long and stands on a page of its own as well. */
  isFolded?: true | "onPhone";
}

/** Every part and their parts, in the order of the page. */
export const withOwn = (parts: Part[]) => parts.flatMap((part) => [part, ...(part.own ?? [])]);

/** Its place on the page. Most factions that have one have only one. */
export const gaugePlace = (index: number) => (index > 0 ? `gauge-${index + 1}` : "gauge");
