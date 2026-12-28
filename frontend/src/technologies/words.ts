import type { EraStart, Gift, Technology, Unlock } from "@/game/technologyTypes";

/* What the row and the inspector of a technology both say. */

export const science = (amount: number) => `${amount.toLocaleString("en")} Science`;

/**
 * Orders of an army that change a Tile, which is what the game calls Landscaping. Those of a City have a kind of their own;
 * for these the backend does not say it.
 */
const landscapingOfArmies = [
  "ActionTypeBuildDam",
  "ActionTypeClearMountain",
  "ActionTypeCutForest",
  "ActionTypePlantForest",
  "ActionTypeStripTile",
];

const isLandscaping = ({ opens, thing }: Unlock) =>
  opens === "action" && (thing?.kind === "constructionAction" || landscapingOfArmies.includes(thing?.key ?? ""));

export const specializing = "Specialize into";

/** More units than this are one link, or folded. */
export const mostUnits = 5;

/** In the order of the page. */
export const kindsOfUnlock: { title: string; colon?: ":"; isOne: (unlock: Unlock) => boolean }[] = [
  { title: "Build", isOne: ({ opens, thing }) => opens === "build" && thing?.kind !== "unit" },
  { title: "Recruit", isOne: ({ opens, thing }) => opens === "build" && thing?.kind === "unit" },
  { title: specializing, isOne: ({ opens }) => opens === "evolution" },
  { title: "Landscaping", colon: ":", isOne: isLandscaping },
  { title: "Order", colon: ":", isOne: (unlock) => unlock.opens === "action" && !isLandscaping(unlock) },
  { title: "Converter", colon: ":", isOne: ({ opens }) => opens === "conversion" },
];

export function giftInWords({ thing, heroes, dust }: Gift): { muted: string; words: string } {
  if (heroes) {
    return { muted: "Choose", words: `1 of ${heroes.amount} Heroes, level ${heroes.fromLevel} to ${heroes.toLevel}` };
  }
  // An amount, or a rule such as "40 + 10 × Era".
  return { muted: "Gives", words: thing?.name ?? (/^\d+$/.test(dust ?? "") ? `${dust} Dust` : `(${dust}) Dust`) };
}

/** For a technology that no Era opens. */
export function questInWords({ era, priceList, sources }: Technology): string | undefined {
  if (era) return undefined;
  if (priceList === undefined) return "A quest gives it finished";
  const quest = sources.find((source) => source.opens === "research");
  return `Can be researched after the quest ${quest?.from?.name ?? quest?.name ?? ""}`.trim();
}

/** "opens once you have 8 technologies, your two starting ones included". The first Era is open from the start. */
export function openingInWords({ technologies }: EraStart, startingOnes: number | undefined): string {
  const whose = startingOnes === undefined ? "the" : startingOnes === 2 ? "your two" : "your";
  return `opens once you have ${technologies} technologies, ${whose} starting ones included`;
}
