import type { ReactNode } from "react";
import { PlaceLink } from "@/app/PlaceLink";
import type { MajorFactionAnswer } from "@/game/factionTypes";
import { LinkOnThisPage } from "@/game/LinkOnThisPage";
import type { Ref } from "@/game/types";

const actionKinds: Ref["kind"][] = ["action", "constructionAction", "factionAction"];

/** Its own actions stand on the page of a faction, so every link to one of them leads there. */
export function LinksOfPage({ faction, children }: { faction: MajorFactionAnswer; children: ReactNode }) {
  const { actions, gauges, technologies } = faction;
  const isIn = (things: Ref[], { key }: Ref) => things.some((other) => other.key === key);
  const own = actions.map(({ ref }) => ref);
  const opened = [...technologies, ...gauges.flatMap(({ steps }) => steps)].flatMap(({ opens }) => opens);
  const linkTo = (thing: Ref, words: ReactNode) => {
    if (isIn(own, thing)) return <PlaceLink id="actions">{words}</PlaceLink>;
    // What only a sentence names, such as a kind of treaty, has a preview but not always an entry in the Codex.
    if (actionKinds.includes(thing.kind) && !isIn(opened, thing)) return <span>{words}</span>;
    return undefined;
  };
  return <LinkOnThisPage value={linkTo}>{children}</LinkOnThisPage>;
}
