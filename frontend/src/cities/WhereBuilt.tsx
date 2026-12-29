import type { District } from "@/game/cityTypes";
import { builderInShort } from "./districtRules";

/** "On land of one of the empire's own Cities", for a District that no City builds. */
export function WhereBuilt({ district }: { district?: District }) {
  const where = district && builderInShort(district).where;
  return where && <div className="muted">{where}</div>;
}
