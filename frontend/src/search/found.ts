import { addressOf } from "@/app/addresses";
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

const found = (hit: Hit): Found => ({
  key: hit.ref.key,
  name: hit.ref.name,
  address: addressOf(hit.ref),
  kind: kindOf(hit),
  thing: hit.ref,
  faction: hit.faction ?? hit.place?.faction,
  place: hit.place,
  points: hit.points,
  line: [hit.line, hit.from && fromWhat(hit.from)].filter(Boolean).join(" · ") || undefined,
});

/** The pages of the site among what is found. The server does not know them, so its numbers are without them. */
export function pagesFound({ q, hits }: SearchAnswer): Found[] {
  const isAName = hits.some(({ ref }) => ref.name.toLowerCase() === q.toLowerCase());
  return sitePagesFor(q, isAName).map((page) => ({ ...page, key: page.address, kind: `Page · ${page.section}` }));
}

/**
 * What a list shows, and how many there are in all. Whoever types "win" wants the page about it more than the first windmill.
 *
 * @param isOfAKind only Quests, for example. No page of the site is one
 */
export function allFound(answer: SearchAnswer, isOfAKind = false): { rows: Found[]; all: number } {
  const pages = isOfAKind ? [] : pagesFound(answer);
  return { rows: [...pages, ...answer.hits.map(found)], all: answer.all + pages.length };
}

/** Two roads of a story can have the same step. */
export function nameOfPlace({ chapter, step, after, afterFailure }: QuestPlace): string {
  const road = after.length > 0 ? ` after ${after.join(" or ")}` : "";
  return `Chapter ${chapter}, step ${step}${road}${afterFailure ? ", only after a failure" : ""}`;
}
