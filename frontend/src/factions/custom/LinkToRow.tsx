import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { changed, useAddress } from "@/app/useAddress";
import { LinkOnThisPage, type LinkTo } from "@/game/LinkOnThisPage";
import { showOpenRow } from "@/parts/openRow";
import { chosenIn } from "./ownFaction";
import { isAPart, type PartForSale } from "./partsForSale";

interface LinkToRowProps {
  parts: PartForSale[];
  children: ReactNode;
}

/** Leads to the row of a trait, and keeps what a player has put together. */
export function LinkToRow({ parts, children }: LinkToRowProps) {
  const { params } = useAddress();
  const linkTo: LinkTo = (thing, words) =>
    isAPart(parts, thing) ? (
      // The page itself goes to another row. Only the one that is open already needs a push.
      <Link
        to={changed("/factions?view=custom", { open: thing.key, ...chosenIn(params) })}
        onClick={() => thing.key === params.get("open") && showOpenRow()}
      >
        {words}
      </Link>
    ) : undefined;
  return <LinkOnThisPage value={linkTo}>{children}</LinkOnThisPage>;
}
