import { addressOf } from "@/app/addresses";
import { changed } from "@/app/useAddress";
import { isFor } from "@/game/isFor";
import { kindIcon } from "@/game/kindIcons";
import type { Named } from "@/game/named";
import type { QuestPlace } from "@/game/questTypes";
import { surestInWords } from "@/game/sources";
import { fromWhat, kindOf } from "@/game/statusWords";
import type { Hit, Ref } from "@/game/types";

/** A thing of the game, or a page of the site. */
export interface Found {
  key: string;
  name: string;
  address: string;
  /** What it is: "Unit". */
  kind: string;
  /** The game's picture of its kind. A page has none. */
  icon?: string;
  /** Not of a page. */
  thing?: Ref;
  faction?: Ref;
  place?: QuestPlace;
  /** What a trait costs in a faction of one's own. */
  points?: number;
  /** What it says. */
  line?: string;
  /** What brings a status, or the surest way to get a unit or a building: who types the name of a thing often asks for it. */
  from?: string;
  /** Not its name or its words were found, but the key that the game has for it. */
  byKey?: true;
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
export const withFaction = (address: string, mine: Named) => changed(address, { faction: mine.key });

export const found = (hit: Hit, mine?: Named): Found => ({
  key: hit.ref.key,
  name: hit.ref.name,
  address: mine && standsInListOf(mine, hit) ? withFaction(addressOf(hit.ref), mine) : addressOf(hit.ref),
  kind: kindOf(hit),
  icon: kindIcon(hit.on === "publicOpinion" ? hit.on : hit.ref.kind),
  thing: hit.ref,
  faction: hit.faction ?? hit.place?.faction,
  place: hit.place,
  points: hit.points,
  line: hit.line,
  from: (hit.from && fromWhat(hit.from)) ?? (hit.sources && surestInWords(hit.sources, mine, hit.ref.kind !== "unit")),
  byKey: hit.byKey,
});

/** Two roads of a story can have the same step. */
export function nameOfPlace({ chapter, step, after, afterFailure }: QuestPlace): string {
  const road = after.length > 0 ? ` after ${after.join(" or ")}` : "";
  return `Chapter ${chapter}, step ${step}${road}${afterFailure ? ", only after a failure" : ""}`;
}
