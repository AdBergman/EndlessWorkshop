import type { ReactNode } from "react";

/** A part of an entry. The list "On this page" is made of the same parts, so it cannot name one that is not there. */
export interface Part {
  /** Its place in the address: "#traits". */
  id: string;
  title: string;
  count?: number;
  content: ReactNode;
  /** Parts of this part. */
  own?: Part[];
  /** A part of a part: closed until a reader opens it. */
  isFolded?: true;
  /** Its content draws the heading, in a box with the rest. */
  hasOwnHeading?: true;
  /** One line that says there is nothing. The list "On this page" leaves it out. */
  isEmpty?: boolean;
}

/** Every part and their parts, in the order of the page. */
export const withOwn = (parts: Part[]) => parts.flatMap((part) => [part, ...(part.own ?? [])]);
