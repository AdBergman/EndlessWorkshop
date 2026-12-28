import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { LinkOnThisPage, type LinkTo } from "@/game/LinkOnThisPage";

/** Around the details of a row. They lead from a hero to an item and on, without leaving the page. */
export const PanelLinks = ({ children }: { children: ReactNode }) => <LinkOnThisPage value={linkTo}>{children}</LinkOnThisPage>;

const linkTo: LinkTo = (thing, words) =>
  thing.kind === "hero" || thing.kind === "equipment" ? (
    <Link to={addressOf(thing)!}>
      {words}
    </Link>
  ) : undefined;
