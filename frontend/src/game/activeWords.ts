import type { Active } from "./types";

type User = "Hero" | "Unit";

/** "once in a battle, up to 3 tiles away, hits 7 tiles". `who` uses it. */
export const activeInWords = (active: Active, who?: User): string => activeFacts(active, who).join(", ");

/** The same, each for a line of its own: when it can be used, how far away, and how much it hits. */
export function activeFacts({ use, range, around, tiles }: Active, who: User = "Hero"): string[] {
  const isAroundIt = range === 0 && around;
  return [
    `${use.charAt(0).toLowerCase()}${use.slice(1)}`.replaceAll("; ", ", "),
    isAroundIt ? `around the ${who}, up to 1 tile away` : rangeInWords(range, who),
    ...(isAroundIt || tiles === 1 ? [] : [tiles === null ? "how many tiles it hits is not known" : `hits ${tiles} tiles`]),
  ];
}

function rangeInWords(range: number | undefined, who: string): string {
  if (range === undefined) return "as far as its own attack";
  if (range === 0) return `where the ${who} stands`;
  return range === 1 ? "1 tile away" : `up to ${range} tiles away`;
}
