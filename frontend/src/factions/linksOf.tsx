import type { MajorFactionAnswer } from "@/game/factionTypes";
import type { LinkTo } from "@/game/LinkOnThisPage";
import type { Ref } from "@/game/types";
import { PlaceLink } from "./PlaceLink";

const actionKinds: Ref["kind"][] = ["action", "constructionAction", "factionAction"];

/** Its own actions stand on the page of a faction, so every link to one of them leads there. */
export function linksOf({ actions, gauges, technologies }: MajorFactionAnswer): LinkTo {
  const isIn = (things: Ref[], { key }: Ref) => things.some((other) => other.key === key);
  const own = actions.map(({ ref }) => ref);
  const opened = [...technologies, ...gauges.flatMap(({ steps }) => steps)].flatMap(({ opens }) => opens);
  return (thing, words) => {
    if (isIn(own, thing)) return <PlaceLink id="actions">{words}</PlaceLink>;
    // What only a sentence names, such as a kind of treaty, has a preview but not always an entry in the Codex.
    if (actionKinds.includes(thing.kind) && !isIn(opened, thing)) return <span>{words}</span>;
    return undefined;
  };
}
