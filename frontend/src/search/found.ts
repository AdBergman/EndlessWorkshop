import { addressOf } from "@/app/addresses";
import { changed } from "@/app/useAddress";
import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import type { QuestPlace } from "@/game/questTypes";
import { fromWhat, kindOf } from "@/game/statusWords";
import type { Hit, Ref, SearchAnswer } from "@/game/types";
import { sitePagesFor } from "./sitePages";

/** A thing of the game, or a page of the site. */
export interface Found {
  key: string;
  name: string;
  address: string;
  /** What it is: "Unit". */
  kind: string;
  /** Not of a page. */
  thing?: Ref;
  faction?: Ref;
  place?: QuestPlace;
  /** What a trait costs in a faction of one's own. */
  points?: number;
  /** What it says, and of a status also what brings it. */
  line?: string;
}

/** Whoever plays a faction comes to the list of that faction, but only when the hit stands in it. */
function standsInListOf(mine: Named, { ref, faction, onlyFor = [] }: Hit): boolean {
  switch (ref.kind) {
    case "technology":
    case "improvement":
    case "district":
    case "extractor":
    case "resource":
      return isFor({ onlyFor }, mine);
    case "unit":
      return faction?.key === mine.key;
    // For a faction these lists only have another order. Nothing is left out of them.
    case "hero":
    case "equipment":
      return true;
    default:
      return false;
  }
}

/** Of an address without a place on its page. */
const withFaction = (address: string, mine: Named) => changed(address, { faction: mine.key });

const found = (hit: Hit, mine?: Named): Found => ({
  key: hit.ref.key,
  name: hit.ref.name,
  address: mine && standsInListOf(mine, hit) ? withFaction(addressOf(hit.ref), mine) : addressOf(hit.ref),
  kind: kindOf(hit),
  thing: hit.ref,
  faction: hit.faction ?? hit.place?.faction,
  place: hit.place,
  points: hit.points,
  line: [hit.line, hit.from && fromWhat(hit.from)].filter(Boolean).join(" · ") || undefined,
});

/** The pages of the site among what is found. The server does not know them, so its numbers are without them. */
export function pagesFound({ q, hits }: SearchAnswer, mine?: Named): Found[] {
  const isAName = hits.some(({ ref }) => ref.name.toLowerCase() === q.toLowerCase());
  return sitePagesFor(q, isAName).map(({ name, section, address, line, isForAFaction }) => ({
    key: address,
    name,
    address: mine && isForAFaction ? withFaction(address, mine) : address,
    kind: section ? `Page · ${section}` : "Page",
    line,
  }));
}

/**
 * What a list shows, and how many there are in all. Whoever types "win" wants the page about it more than the first windmill.
 *
 * @param mine the faction that the reader plays
 * @param isOfAKind only Quests, for example. No page of the site is one
 */
export function allFound(answer: SearchAnswer, mine?: Named, isOfAKind = false): { rows: Found[]; all: number } {
  const pages = isOfAKind ? [] : pagesFound(answer, mine);
  return { rows: [...pages, ...answer.hits.map((hit) => found(hit, mine))], all: answer.all + pages.length };
}

/** Two roads of a story can have the same step. */
export function nameOfPlace({ chapter, step, after, afterFailure }: QuestPlace): string {
  const road = after.length > 0 ? ` after ${after.join(" or ")}` : "";
  return `Chapter ${chapter}, step ${step}${road}${afterFailure ? ", only after a failure" : ""}`;
}
