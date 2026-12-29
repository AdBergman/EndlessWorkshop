import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import type { Technology, Unlock } from "@/game/technologyTypes";

/* What the row and the details of a technology both say. */

export const technologies = (amount: number) => `${amount} ${amount === 1 ? "technology" : "technologies"}`;

/** Every faction begins with some technologies: one of its traits gives them. They cost nothing, and they count for the Eras. */
export const isStartingFor = (technology: Technology, faction: Pick<Named, "key">) =>
  isFor(technology, faction) && technology.sources.some((source) => source.way === "trait" && isFor(source, faction));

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

/** More units than this are one link, or folded. */
export const mostUnits = 5;

/** In the order of the page. */
const kindsOfUnlock: { title: string; colon?: ":"; isOne: (unlock: Unlock) => boolean }[] = [
  { title: "Build", isOne: ({ opens, thing }) => opens === "build" && thing?.kind !== "unit" },
  { title: "Recruit", isOne: ({ opens, thing }) => opens === "build" && thing?.kind === "unit" },
  { title: "Specialize into", isOne: isEvolution },
  { title: "Landscaping", colon: ":", isOne: isLandscaping },
  { title: "Order", colon: ":", isOne: (unlock) => unlock.opens === "action" && !isLandscaping(unlock) },
  { title: "Converter", colon: ":", isOne: ({ opens }) => opens === "conversion" },
];

export function isEvolution({ opens }: Unlock): boolean {
  return opens === "evolution";
}

export const inPageOrder = (unlocks: Unlock[]) => kindsOfUnlock.flatMap(({ isOne }) => unlocks.filter(isOne));

/** Beside its name: "Farm, District". */
export function kindInWords(unlock: Unlock): string {
  if (unlock.opens === "conversion") return "converter";
  if (unlock.opens === "action") return isLandscaping(unlock) ? "landscaping" : "order";
  return unlock.thing?.kind === "district" ? "District" : unlock.thing?.kind === "improvement" ? "improvement" : "unit";
}

/** The quest that a technology without an Era comes from, and whether it still has to be researched then. */
export function questOf({ era, priceList, sources }: Technology) {
  if (era) return undefined;
  const isGiven = priceList === undefined;
  return { isGiven, source: sources.find(({ way, opens }) => (isGiven ? way === "quest" : opens === "research")) };
}
