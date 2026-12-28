import { addressOf } from "@/app/addresses";
import type { QuestPlace } from "@/game/questTypes";
import { kindOf } from "@/game/statusWords";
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
  line?: string;
}

const found = (hit: Hit, address: string): Found => ({
  key: hit.ref.key,
  name: hit.ref.name,
  address,
  kind: kindOf(hit),
  thing: hit.ref,
  faction: hit.faction ?? hit.place?.faction,
  place: hit.place,
  points: hit.points,
  line: hit.line,
});

/** Whoever types "win" wants the page about it more than the first windmill. */
export const allFound = ({ q, hits }: SearchAnswer, addressIn = addressOf): Found[] => [
  ...sitePagesFor(q).map((page) => ({ ...page, key: page.address, kind: `Page · ${page.section}` })),
  ...hits.map((hit) => found(hit, addressIn(hit.ref))),
];

/** Two roads of a story can have the same step. */
export function nameOfPlace({ chapter, step, after, afterFailure }: QuestPlace): string {
  const road = after.length > 0 ? ` after ${after.join(" or ")}` : "";
  return `Chapter ${chapter}, step ${step}${road}${afterFailure ? ", only after a failure" : ""}`;
}
