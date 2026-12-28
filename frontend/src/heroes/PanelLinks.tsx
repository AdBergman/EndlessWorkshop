import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { LinkOnThisPage, type LinkTo } from "@/game/LinkOnThisPage";
import { fromPanel } from "@/parts/usePanel";

/** Around a panel of this page. It leads from a hero to an item and on, and each of them has a way back to the one before it. */
export const PanelLinks = ({ children }: { children: ReactNode }) => <LinkOnThisPage value={linkTo}>{children}</LinkOnThisPage>;

const linkTo: LinkTo = (thing, words) =>
  thing.kind === "hero" || thing.kind === "equipment" ? (
    <Link to={addressOf(thing)!} state={fromPanel}>
      {words}
    </Link>
  ) : undefined;
