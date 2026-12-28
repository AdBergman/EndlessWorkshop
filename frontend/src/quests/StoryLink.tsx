import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Named } from "@/game/named";
import type { Ref } from "@/game/types";
import { storyAddress, type StoryState } from "./addresses";

interface StoryLinkProps {
  faction: Named;
  quest?: Ref;
  "aria-current"?: "true" | "page";
  "data-opens"?: true;
  children: ReactNode;
}

/** Leads to the map of a story, and tells its page whose it is, so that its title is there before the rest. */
export function StoryLink({ faction, quest, children, ...rest }: StoryLinkProps) {
  return (
    <Link to={storyAddress(faction, quest)} state={{ faction } satisfies StoryState} {...rest}>
      {children}
    </Link>
  );
}
