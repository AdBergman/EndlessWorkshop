import { Link } from "react-router-dom";
import { PlaceLink } from "@/app/PlaceLink";
import type { MajorFactionAnswer } from "@/game/factionTypes";
import type { LinkTo } from "@/game/LinkOnThisPage";
import type { Ref } from "@/game/types";

const actionKinds: Ref["kind"][] = ["action", "constructionAction", "factionAction"];

/**
 * Its own actions stand on the page of a faction, so every link to one of them leads there.
 *
 * @param address of that page, where a reader is on another one
 */
export function linksOf({ actions, otherPowers, gauges, technologies }: MajorFactionAnswer, address?: string): LinkTo {
  const isIn = (things: Ref[], { key }: Ref) => things.some((other) => other.key === key);
  const own = actions.map(({ ref }) => ref);
  const opened = [...technologies, ...gauges.flatMap(({ steps }) => steps)].flatMap(({ opens }) => opens);
  const withEntry = [...opened, ...otherPowers.map(({ ref }) => ref)];
  return (thing, words) => {
    if (isIn(own, thing)) return address ? <Link to={`${address}#actions`}>{words}</Link> : <PlaceLink id="actions">{words}</PlaceLink>;
    // What only a sentence names, such as a kind of treaty, has a preview but not always an entry in the Codex.
    if (actionKinds.includes(thing.kind) && !isIn(withEntry, thing)) return <span>{words}</span>;
    return undefined;
  };
}
