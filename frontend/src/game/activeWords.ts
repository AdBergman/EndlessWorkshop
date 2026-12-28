import type { Active } from "./types";

/** "once in a battle · up to 3 tiles away · hits 7 tiles". `who` uses it. */
export function activeInWords({ use, range, around, tiles }: Active, who: "Hero" | "Unit" = "Hero"): string {
  const isAroundIt = range === 0 && around;
  return [
    `${use.charAt(0).toLowerCase()}${use.slice(1)}`,
    isAroundIt ? `around the ${who}, up to 1 tile away` : rangeInWords(range, who),
    ...(isAroundIt || tiles === 1 ? [] : [tiles === null ? "how many tiles it hits is not known" : `hits ${tiles} tiles`]),
  ].join(" · ");
}

function rangeInWords(range: number | undefined, who: string): string {
  if (range === undefined) return "as far as its own attack";
  if (range === 0) return `where the ${who} stands`;
  return range === 1 ? "1 tile away" : `up to ${range} tiles away`;
}
