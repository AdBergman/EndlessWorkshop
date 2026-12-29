import type { Named } from "@/game/named";
import type { SearchAnswer } from "@/game/types";
import { found, withFaction, type Found } from "./found";
import { sitePagesFor } from "./sitePages";

/** The pages of the site among what is found. The server does not know them, so its numbers are without them. */
export function pagesFound({ q, hits }: SearchAnswer, mine?: Named): Found[] {
  const isAName = hits.some(({ ref }) => ref.name.toLowerCase() === q.toLowerCase());
  return sitePagesFor(q, isAName).map(({ name, section, address, line, isForAFaction }) => ({
    key: address,
    name,
    address: mine && isForAFaction ? withFaction(address, mine) : address,
    kind: section ? `Page in ${section}` : "Page",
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
