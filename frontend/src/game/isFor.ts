import type { Named } from "./named";
import type { Ref } from "./types";

/** Something without factions of its own is for all of them, and without a faction everything is meant. */
export const isFor = ({ onlyFor }: { onlyFor: Ref[] }, faction: Pick<Named, "key"> | undefined) =>
  !faction || onlyFor.length === 0 || onlyFor.some((other) => other.key === faction.key);
